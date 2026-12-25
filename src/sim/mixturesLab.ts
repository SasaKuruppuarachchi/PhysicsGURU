/**
 * Lumped heat model of the method-of-mixtures experiment (Experiment 26).
 *
 * Bodies: heater water (T_hw), sample bulk (T_s), sample-thermometer bulb (T_th),
 * calorimeter + water (θ). Explicit Euler on a fixed step DT (0.05 s simulated).
 *
 * Heater (sample in the steam heater):
 *   dT_hw/dt = heaterRate (burner on, until T_steam)       | −(T_hw − T_room)/τ_cool (burner off)
 *   dT_s/dt  = (T_hw − T_s)/τ_h
 *   dT_th/dt = (w·T_hw + (1−w)·T_s − T_th)/τ_th
 * Transfer: T_s ← T_s − k_x·(t_transfer + t_fall); a very fast dump may splash water out.
 * Calorimeter + water + sample:
 *   m_s·S·dT_s/dt = −K·(T_s − θ)
 *   C·dθ/dt       =  K·(T_s − θ) − h·(θ − T_room) − P_evap + P_radiant
 *   C = m_w·S_w + m_c·S_c,   K = m_s·S/τ_mix (stirred) … /stillMixFactor (not stirred)
 *   P_evap = e·(θ − T_room + offset) (e depends on the lid); evaporated mass = P_evap/L.
 *
 * Pure TypeScript: no React, no three.js. Rendering only reads `state`.
 */

import { DT, PARAMS } from './params';
import { createRng, type Rng } from './rng';
import {
  DENSITY_WATER,
  LATENT_HEAT_WATER,
  MATERIALS,
  MATERIAL_IDS,
  S_COPPER_CALORIMETER,
  S_WATER,
  type Material,
  type MaterialId,
} from './materials';
import { steamTemperature } from './environment';
import type { MistakeTag } from './mistakes';

export interface LabConfig {
  seed: number;
  altitudeM?: number;
  /** force a material (tests, debug); otherwise picked from the seed */
  materialId?: MaterialId;
  /** calorimeter specific heat capacity, J kg⁻¹ K⁻¹ (default copper 385) */
  calorimeterS?: number;
  /** simulation step, s (tests may use a smaller one for the convergence check) */
  dt?: number;
  /** chosen instead of drawn from the seed: a "What if?" test compares two known labs (D94) */
  hidden?: Partial<Hidden>;
}

/** Values hidden from the student, fixed for one attempt. */
export interface Hidden {
  material: MaterialId;
  S: number;
  sampleMass: number;
  calorimeterMass: number;
  calorimeterS: number;
  roomTemp: number;
  steamTemp: number;
  tauHeater: number;
  tauMix: number;
  lossCoefficient: number;
  initialWaterTemp: number;
}

export type SampleLocation = 'heater' | 'chute' | 'calorimeter';

export interface LabState {
  t: number;
  burnerOn: boolean;
  screenPlaced: boolean;
  lidOn: boolean;
  heaterWaterTemp: number;
  sampleTemp: number;
  sampleThermoTemp: number;
  sampleLocation: SampleLocation;
  /** water currently in the calorimeter, kg */
  waterMass: number;
  /** calorimeter water temperature θ, °C */
  waterTemp: number;
  lastStirT: number;
  /** time the stopper was opened (transfer start), or null */
  transferT: number | null;
  transferDuration: number | null;
  splashedMass: number;
  spilledMass: number;
  evaporatedMass: number;
  /** longest gap without stirring between transfer and the water's true peak, s */
  longestStirGapDuringRise: number;
  /** true peak of θ after transfer (for scoring; the student never sees it) */
  peakTemp: number | null;
  peakT: number | null;
  /** sample bulk temperature at the moment it left the heater */
  sampleTempAtTransfer: number | null;
  /** sample temperature as it enters the water */
  sampleTempAfterChute: number | null;
  lidOffDuringMix: boolean;
  /** energy bookkeeping since transfer, J */
  energy: { fromSample: number; toEnvironment: number; fromRadiant: number };
}

export interface LabSnapshot {
  state: LabState;
  splashDraws: number;
  stirGapStart: number;
  risePhase: boolean;
}

export class MixturesLab {
  readonly hidden: Hidden;
  readonly state: LabState;
  readonly dt: number;
  private rngSplash: Rng;
  private splashDraws = 0;
  private readonly seed: number;
  private stirGapStart = 0;
  private risePhase = false;

  constructor(cfg: LabConfig) {
    this.dt = cfg.dt ?? DT;
    const rng = createRng(cfg.seed);
    const material: Material = MATERIALS[cfg.materialId ?? rng.fork('material').pick(MATERIAL_IDS)];
    const r = rng.fork('params');
    const roomTemp = r.uniform(
      PARAMS.roomTemp.mean - PARAMS.roomTemp.spread,
      PARAMS.roomTemp.mean + PARAMS.roomTemp.spread,
    );
    this.hidden = {
      material: material.id,
      S: material.S,
      sampleMass: r.uniform(material.massRange[0], material.massRange[1]),
      calorimeterMass: r.uniform(PARAMS.calorimeterMass[0], PARAMS.calorimeterMass[1]),
      calorimeterS: cfg.calorimeterS ?? S_COPPER_CALORIMETER,
      roomTemp,
      steamTemp: steamTemperature(cfg.altitudeM ?? 0),
      tauHeater: r.uniform(material.tauHeater[0], material.tauHeater[1]),
      tauMix: material.tauMix * r.uniform(0.9, 1.1),
      lossCoefficient: r.uniform(PARAMS.lossCoefficient[0], PARAMS.lossCoefficient[1]),
      initialWaterTemp: roomTemp - r.uniform(PARAMS.waterBelowRoom[0], PARAMS.waterBelowRoom[1]),
      ...cfg.hidden,
    };
    this.seed = cfg.seed;
    this.rngSplash = rng.fork('splash');
    this.state = {
      t: 0,
      burnerOn: false,
      screenPlaced: true,
      lidOn: true,
      heaterWaterTemp: this.hidden.roomTemp,
      sampleTemp: this.hidden.roomTemp,
      sampleThermoTemp: this.hidden.roomTemp,
      sampleLocation: 'heater',
      waterMass: 0,
      waterTemp: this.hidden.initialWaterTemp,
      lastStirT: 0,
      transferT: null,
      transferDuration: null,
      splashedMass: 0,
      spilledMass: 0,
      evaporatedMass: 0,
      longestStirGapDuringRise: 0,
      peakTemp: null,
      peakT: null,
      sampleTempAtTransfer: null,
      sampleTempAfterChute: null,
      lidOffDuringMix: false,
      energy: { fromSample: 0, toEnvironment: 0, fromRadiant: 0 },
    };
  }

  // ---------- geometry ----------

  get calorimeterArea(): number {
    const d = PARAMS.calorimeterInnerDiameter;
    return (Math.PI * d * d) / 4;
  }

  get sampleVolume(): number {
    return this.hidden.sampleMass / MATERIALS[this.hidden.material].density;
  }

  /** Water level height inside the calorimeter, m (includes the sample once it is in). */
  waterLevel(withSample = this.state.sampleLocation === 'calorimeter'): number {
    const v = this.state.waterMass / DENSITY_WATER + (withSample ? this.sampleVolume : 0);
    return v / this.calorimeterArea;
  }

  /** Gap between the water surface and the rim, m. */
  gapBelowRim(withSample = this.state.sampleLocation === 'calorimeter'): number {
    return PARAMS.calorimeterInnerHeight - this.waterLevel(withSample);
  }

  /** Water mass that puts the level `gap` below the rim once the sample is in, kg. */
  waterMassForGap(gap: number): number {
    const v = this.calorimeterArea * (PARAMS.calorimeterInnerHeight - gap) - this.sampleVolume;
    return Math.max(0, v * DENSITY_WATER);
  }

  // ---------- true masses (what a perfect balance would show), kg ----------

  get massEmptyCalorimeter(): number {
    return this.hidden.calorimeterMass;
  }
  get massWithWater(): number {
    return this.hidden.calorimeterMass + this.state.waterMass;
  }
  get massWithSample(): number {
    return (
      this.hidden.calorimeterMass +
      this.state.waterMass +
      (this.state.sampleLocation === 'calorimeter' ? this.hidden.sampleMass : 0)
    );
  }

  /** Heat capacity of calorimeter + water now, J/K. Only the wetted part of the wall follows θ. */
  get heatCapacity(): number {
    const wetted = Math.min(1, this.waterLevel() / PARAMS.calorimeterInnerHeight);
    const calFraction = 0.6 + 0.4 * wetted; // base + wetted wall [estimated]
    return (
      this.state.waterMass * S_WATER +
      this.hidden.calorimeterMass * this.hidden.calorimeterS * calFraction
    );
  }

  get isSampleSteady(): boolean {
    return this.state.sampleTemp >= this.hidden.steamTemp - PARAMS.steadyTolerance;
  }

  /** Mistakes visible from the apparatus state alone (the game adds reading/UI mistakes). */
  mistakes(): MistakeTag[] {
    const s = this.state;
    const tags: MistakeTag[] = [];
    if (!s.screenPlaced) tags.push('missing_screen');
    if (s.transferT !== null) {
      const gap = this.gapBelowRim(true) + s.spilledMass / DENSITY_WATER / this.calorimeterArea;
      if (gap < PARAMS.overfillGap) tags.push('overfill');
      if (gap > PARAMS.underfillGap) tags.push('underfill');
      if (
        s.sampleTempAtTransfer !== null &&
        s.sampleTempAtTransfer < this.hidden.steamTemp - PARAMS.steadyTolerance
      )
        tags.push('early_transfer');
      if (s.splashedMass > 0) tags.push('splash');
      if (s.spilledMass > 0) tags.push('spill');
      if ((s.transferDuration ?? 0) > PARAMS.slowTransferS) tags.push('slow_transfer');
      if (s.longestStirGapDuringRise > PARAMS.poorStirringGap) tags.push('poor_stirring');
      if (s.lidOffDuringMix) tags.push('lid_off');
    }
    return tags;
  }

  /** Snapshot of everything that changes (for "restart this step" in practice mode). */
  snapshot(): LabSnapshot {
    return {
      state: structuredClone(this.state),
      splashDraws: this.splashDraws,
      stirGapStart: this.stirGapStart,
      risePhase: this.risePhase,
    };
  }

  restore(snap: LabSnapshot): void {
    Object.assign(this.state, structuredClone(snap.state));
    this.stirGapStart = snap.stirGapStart;
    this.risePhase = snap.risePhase;
    // replay the splash stream so later draws stay deterministic
    this.rngSplash = createRng(this.seed).fork('splash');
    for (let i = 0; i < snap.splashDraws; i++) this.rngSplash.next();
    this.splashDraws = snap.splashDraws;
  }

  // ---------- actions ----------

  setBurner(on: boolean): void {
    this.state.burnerOn = on;
  }
  setScreen(placed: boolean): void {
    this.state.screenPlaced = placed;
  }
  setLid(on: boolean): void {
    this.state.lidOn = on;
  }

  /** Pour water into the calorimeter (kg). Water is at the tap temperature. */
  pourWater(mass: number): void {
    // at the brim the rest runs over the side: the can holds no more than it holds
    const room = this.gapBelowRim() * this.calorimeterArea * DENSITY_WATER;
    mass = Math.min(mass, room);
    if (mass <= 0) return;
    const s = this.state;
    const total = s.waterMass + mass;
    s.waterTemp =
      s.waterMass > 0
        ? (s.waterTemp * s.waterMass + this.hidden.initialWaterTemp * mass) / total
        : this.hidden.initialWaterTemp;
    s.waterMass = total;
  }

  /** Remove water (e.g. undo an overfill with a pipette), kg. */
  removeWater(mass: number): void {
    this.state.waterMass = Math.max(0, this.state.waterMass - mass);
  }

  stir(): void {
    const s = this.state;
    if (this.risePhase) {
      s.longestStirGapDuringRise = Math.max(s.longestStirGapDuringRise, s.t - this.stirGapStart);
      this.stirGapStart = s.t;
    }
    s.lastStirT = s.t;
  }

  /**
   * Open the stopper and let the sample fall through the chute into the calorimeter.
   * `duration` is how long the pour takes, s (the student's hold gesture).
   * Advances simulated time by duration + fall time.
   */
  transfer(duration: number): { splashed: boolean; spilled: boolean } {
    const s = this.state;
    if (s.sampleLocation !== 'heater') throw new Error('sample already transferred');
    s.transferT = s.t;
    s.transferDuration = duration;
    s.sampleTempAtTransfer = s.sampleTemp;

    // In the chute: no more heating; it loses heat to the air (the calorimeter keeps evolving).
    s.sampleLocation = 'chute';
    const travel = duration + PARAMS.chuteFallTime;
    this.advance(travel);
    s.sampleTemp -= PARAMS.transferLossRate * travel;
    s.sampleTempAfterChute = s.sampleTemp;

    // Splash: a very fast dump may throw out some water.
    let splashed = false;
    if (duration < PARAMS.splashBelowS) {
      const p = PARAMS.splashMaxProbability * (1 - duration / PARAMS.splashBelowS);
      this.splashDraws++;
      if (this.rngSplash.chance(p)) {
        this.splashDraws++;
        const m = Math.min(
          s.waterMass,
          this.rngSplash.uniform(PARAMS.splashMass[0], PARAMS.splashMass[1]),
        );
        s.waterMass -= m;
        s.splashedMass += m;
        splashed = true;
      }
    }

    s.sampleLocation = 'calorimeter';
    s.sampleThermoTemp = s.sampleTemp;

    // Overfilled: water above the spill level runs over the rim.
    let spilled = false;
    const over = PARAMS.spillGap - this.gapBelowRim(true);
    if (over > 0) {
      const m = Math.min(s.waterMass, over * this.calorimeterArea * DENSITY_WATER);
      s.waterMass -= m;
      s.spilledMass += m;
      spilled = m > 0;
    }

    s.energy = { fromSample: 0, toEnvironment: 0, fromRadiant: 0 };
    this.risePhase = true;
    this.stirGapStart = s.t;
    s.peakTemp = s.waterTemp;
    s.peakT = s.t;
    return { splashed, spilled };
  }

  /** Advance by `seconds` of simulated time in fixed steps. */
  advance(seconds: number): void {
    const n = Math.round(seconds / this.dt);
    for (let i = 0; i < n; i++) this.step();
  }

  /** One fixed step. */
  step(): void {
    const s = this.state;
    const h = this.hidden;
    const dt = this.dt;

    // Heater water
    if (s.burnerOn) {
      s.heaterWaterTemp = Math.min(h.steamTemp, s.heaterWaterTemp + PARAMS.heaterRate * dt);
    } else {
      s.heaterWaterTemp += (-(s.heaterWaterTemp - h.roomTemp) / PARAMS.heaterCoolTau) * dt;
    }

    // Calorimeter environment terms
    const evapCoef = s.lidOn ? PARAMS.evapLidOn : PARAMS.evapLidOff;
    const pEvap =
      s.waterMass > 0 ? Math.max(0, evapCoef * (s.waterTemp - h.roomTemp + PARAMS.evapOffset)) : 0;
    const pLoss = h.lossCoefficient * (s.waterTemp - h.roomTemp);
    const pRad = !s.screenPlaced && s.burnerOn ? PARAMS.radiantNoScreen : 0;

    if (s.sampleLocation === 'chute') {
      if (s.waterMass > 0) s.waterTemp += ((-pLoss - pEvap + pRad) / this.heatCapacity) * dt;
    } else if (s.sampleLocation === 'heater') {
      s.sampleTemp += ((s.heaterWaterTemp - s.sampleTemp) / h.tauHeater) * dt;
      const target =
        PARAMS.thermoSteamWeight * s.heaterWaterTemp +
        (1 - PARAMS.thermoSteamWeight) * s.sampleTemp;
      s.sampleThermoTemp += ((target - s.sampleThermoTemp) / PARAMS.thermoTau) * dt;
      if (s.waterMass > 0) {
        s.waterTemp += ((-pLoss - pEvap + pRad) / this.heatCapacity) * dt;
      }
    } else {
      const sinceStir = s.t - s.lastStirT;
      const stirred = Math.exp(-sinceStir / PARAMS.stirDecayTau);
      const kStir = (h.sampleMass * h.S) / h.tauMix;
      const k = kStir / PARAMS.stillMixFactor + (kStir - kStir / PARAMS.stillMixFactor) * stirred;
      const q = k * (s.sampleTemp - s.waterTemp); // W, sample → water
      s.sampleTemp -= (q / (h.sampleMass * h.S)) * dt;
      s.waterTemp += ((q - pLoss - pEvap + pRad) / this.heatCapacity) * dt;
      s.sampleThermoTemp = s.sampleTemp;
      if (!s.lidOn) s.lidOffDuringMix = true;
      s.energy.fromSample += q * dt;
      s.energy.toEnvironment += (pLoss + pEvap) * dt;
      s.energy.fromRadiant += pRad * dt;

      if (this.risePhase) {
        if (s.peakTemp === null || s.waterTemp > s.peakTemp) {
          s.peakTemp = s.waterTemp;
          s.peakT = s.t + dt;
        } else if (s.waterTemp < s.peakTemp - 0.02) {
          // the rise is over once θ is clearly falling
          this.risePhase = false;
          s.longestStirGapDuringRise = Math.max(
            s.longestStirGapDuringRise,
            s.t - this.stirGapStart,
          );
        }
      }
    }

    // Evaporated mass (lowers m₃ slightly; matters when the lid is off)
    const dm = (pEvap / LATENT_HEAT_WATER) * dt;
    s.waterMass = Math.max(0, s.waterMass - dm);
    s.evaporatedMass += dm;

    s.t += dt;
  }
}
