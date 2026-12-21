/**
 * Lumped model of the dew point experiment (teacher's sheet 30, NIE 2017 no. 29): water in a
 * polished calorimeter on insulating supports, cooled by small ice pieces pushed under with a
 * wire-gauze stirrer, beside a dry polished reference calorimeter. Explicit Euler on DT.
 *
 * Water + calorimeter (θ_w), C·dθ_w/dt = −Σ qᵢ − h·(θ_w − T_room) + P_film
 * The outer wall (θ_s) sits between the water and the air, and follows with a lag:
 *   θ_s* = (h_w·θ_w + h_a·T_room)/(h_w + h_a),   dθ_s/dt = (θ_s* − θ_s)/τ
 * (stirring raises h_w and shortens τ; a fan raises h_a). The dew film on the wall:
 *   dm_f/dt = k·(p_v − p_sat(θ_s))   (forms below the dew point, dries above it)
 * so the film appears a little after the wall reaches the dew point while cooling, and clears a
 * little after while warming: the reading when it appears (T₂) is low, when it clears (T₁) high,
 * and their mean is close to the dew point, as the sheet says. Breath adds a film at once.
 *
 * Pure TypeScript: no React, no three.js. Rendering only reads `state`.
 */

import { DT, PARAMS } from './params';
import { DEW_PARAMS as P } from './dewParams';
import { createRng } from './rng';
import { DENSITY_WATER, S_COPPER_CALORIMETER, S_WATER } from './materials';
import { svp, svpInverse } from './vapour';
import type { MistakeTag } from './mistakes';

export interface DewLabConfig {
  seed: number;
  dt?: number;
}

export interface DewHidden {
  roomStart: number;
  /** °C per second */
  roomDrift: number;
  /** the room air's vapour pressure, kPa (constant: the moisture in the air) */
  vapourPressure: number;
  dewPoint: number;
  /** relative humidity at the start (true RH at room temperature θ is p_v / p_sat(θ)) */
  humidity: number;
  tapTemp: number;
  calorimeterMass: number;
  lossCoefficient: number;
}

export interface DewPiece {
  mass: number;
  initial: number;
}

/** What happened during one cooling–warming trial (for mistakes and scoring). */
export interface DewTrialLog {
  piecesAdded: number;
  tooFast: number;
  longestStirGap: number;
  /** water temperature when the dew film became visible / clear again, and when */
  appearTemp: number | null;
  appearT: number | null;
  clearTemp: number | null;
  clearT: number | null;
  minTemp: number | null;
  fanSeconds: number;
  /** heat flows since the trial began, J (for the energy check) */
  energy: { toIce: number; fromRoom: number; fromFilm: number };
}

export interface DewState {
  t: number;
  trial: number;
  waterMass: number;
  waterTemp: number;
  /** outer surface of the calorimeter with water */
  wallTemp: number;
  /** dew film on that wall, kg (from the air) */
  film: number;
  /** film left by breath, kg */
  breath: number;
  pieces: DewPiece[];
  nextPiece: number;
  lastStirT: number;
  fanOn: boolean;
  /** NIE's glass sheet in front of the calorimeters (keeps breath off) */
  screen: boolean;
  /** the polished reference calorimeter stands beside it */
  reference: boolean;
  log: DewTrialLog;
}

export interface DewSnapshot {
  state: DewState;
}

function emptyLog(): DewTrialLog {
  return {
    piecesAdded: 0,
    tooFast: 0,
    longestStirGap: 0,
    appearTemp: null,
    appearT: null,
    clearTemp: null,
    clearT: null,
    minTemp: null,
    fanSeconds: 0,
    energy: { toIce: 0, fromRoom: 0, fromFilm: 0 },
  };
}

export class DewLab {
  readonly hidden: DewHidden;
  readonly state: DewState;
  readonly dt: number;
  private readonly pieceMasses: number[] = [];
  /** visible film this step (for the appear / clear crossings) */
  private wasVisible = false;

  constructor(cfg: DewLabConfig) {
    this.dt = cfg.dt ?? DT;
    const r = createRng(cfg.seed).fork('dew-params');
    const roomStart = r.uniform(
      P.roomTemp.mean - P.roomTemp.spread,
      P.roomTemp.mean + P.roomTemp.spread,
    );
    const humidity = r.uniform(P.humidity[0], P.humidity[1]);
    const vapourPressure = humidity * svp(roomStart);
    this.hidden = {
      roomStart,
      roomDrift: r.uniform(P.roomDrift[0], P.roomDrift[1]) / 3600,
      vapourPressure,
      dewPoint: svpInverse(vapourPressure),
      humidity,
      tapTemp: roomStart - r.uniform(P.tapBelowRoom[0], P.tapBelowRoom[1]),
      calorimeterMass: r.uniform(P.calorimeterMass[0], P.calorimeterMass[1]),
      lossCoefficient: r.uniform(P.lossCoefficient[0], P.lossCoefficient[1]),
    };
    const rp = createRng(cfg.seed).fork('dew-pieces');
    for (let i = 0; i < P.piecesPerTrial * 4; i++)
      this.pieceMasses.push(rp.uniform(P.pieceMass[0], P.pieceMass[1]));
    this.state = {
      t: 0,
      trial: 0,
      waterMass: 0,
      waterTemp: roomStart,
      wallTemp: roomStart,
      film: 0,
      breath: 0,
      pieces: [],
      nextPiece: 0,
      lastStirT: 0,
      fanOn: true,
      screen: false,
      reference: true,
      log: emptyLog(),
    };
  }

  // ---------- environment ----------

  /** Room temperature now, °C. */
  roomTemp(t = this.state.t): number {
    return this.hidden.roomStart + Math.min(this.hidden.roomDrift * t, P.roomDriftMax);
  }

  /** True relative humidity at room temperature `theta`, 0..1. */
  humidityAt(theta: number): number {
    return this.hidden.vapourPressure / svp(theta);
  }

  // ---------- geometry ----------

  get calorimeterArea(): number {
    const d = PARAMS.calorimeterInnerDiameter;
    return (Math.PI * d * d) / 4;
  }
  /** Wetted outer wall area, m² (side up to the water level, and the bottom). */
  get wallArea(): number {
    const d = PARAMS.calorimeterInnerDiameter;
    return Math.PI * d * this.waterLevel() + this.calorimeterArea;
  }
  get iceMass(): number {
    return this.state.pieces.reduce((a, p) => a + p.mass, 0);
  }
  waterLevel(): number {
    return (this.state.waterMass + this.iceMass) / DENSITY_WATER / this.calorimeterArea;
  }
  fillShare(): number {
    return this.waterLevel() / PARAMS.calorimeterInnerHeight;
  }
  waterMassForShare(share: number): number {
    return share * PARAMS.calorimeterInnerHeight * this.calorimeterArea * DENSITY_WATER;
  }
  get heatCapacity(): number {
    return this.state.waterMass * S_WATER + this.hidden.calorimeterMass * S_COPPER_CALORIMETER;
  }
  get nextPieceMass(): number {
    return this.pieceMasses[this.state.nextPiece % this.pieceMasses.length]!;
  }
  lastPieceLeft(share: number = P.tooFastShare): boolean {
    const p = this.state.pieces[this.state.pieces.length - 1];
    return !!p && p.mass > share * p.initial;
  }

  /** Film the eye sees: from the air and from breath, kg. */
  get visibleFilm(): number {
    return this.state.film + this.state.breath;
  }
  /** The film from the air alone has reached the visible amount. */
  get filmVisible(): boolean {
    return this.state.film >= P.filmVisible;
  }

  // ---------- actions ----------

  /** Pour tap water, kg. */
  pourWater(mass: number): void {
    // at the brim the rest runs over the side: the can holds no more than it holds
    mass = Math.min(mass, this.waterMassForShare(1) - this.state.waterMass - this.iceMass);
    if (mass <= 0) return;
    const s = this.state;
    const total = s.waterMass + mass;
    s.waterTemp =
      s.waterMass > 0
        ? (s.waterTemp * s.waterMass + this.hidden.tapTemp * mass) / total
        : this.hidden.tapTemp;
    s.waterMass = total;
    s.wallTemp = s.waterTemp + (s.wallTemp - s.waterTemp) * 0.5;
  }
  removeWater(mass: number): void {
    this.state.waterMass = Math.max(0, this.state.waterMass - mass);
  }
  stir(): void {
    this.state.lastStirT = this.state.t;
  }
  setFan(on: boolean): void {
    this.state.fanOn = on;
  }
  setScreen(on: boolean): void {
    this.state.screen = on;
  }
  setReference(on: boolean): void {
    this.state.reference = on;
  }
  /** The student's breath reaches the wall (looking closely without the glass sheet). */
  breathe(): void {
    if (this.state.screen) return;
    this.state.breath = Math.max(this.state.breath, P.breathFilm);
  }

  /** One small piece into the water (tongs, pushed under by the stirrer). */
  addPiece(): number {
    const s = this.state;
    const m = this.nextPieceMass;
    if (this.lastPieceLeft()) s.log.tooFast++;
    s.pieces.push({ mass: m, initial: m });
    s.nextPiece++;
    s.log.piecesAdded++;
    return m;
  }

  /** The next cooling–warming trial starts from the water as it is. */
  newTrial(): void {
    this.state.trial++;
    this.state.log = emptyLog();
    this.wasVisible = this.filmVisible;
  }

  advance(seconds: number): void {
    const n = Math.round(seconds / this.dt);
    for (let i = 0; i < n; i++) this.step();
  }

  step(): void {
    const s = this.state;
    const h = this.hidden;
    const log = s.log;
    const dt = this.dt;
    const room = this.roomTemp();
    if (s.waterMass > 0) {
      if (s.fanOn) log.fanSeconds += dt;
      const sinceStir = s.t - s.lastStirT;
      const stirred = Math.exp(-sinceStir / P.stirDecayTau);
      if (s.pieces.length > 0 || s.waterTemp < room - 1)
        log.longestStirGap = Math.max(log.longestStirGap, sinceStir);

      // the wall between the water and the air, with a lag
      const hw = P.hWaterStill + (P.hWaterStirred - P.hWaterStill) * stirred;
      const ha = s.fanOn ? P.hAirFan : P.hAirStill;
      const steady = (hw * s.waterTemp + ha * room) / (hw + ha);
      const tau = P.wallTauStill + (P.wallTauStirred - P.wallTauStill) * stirred;
      s.wallTemp += ((steady - s.wallTemp) * dt) / tau;

      // dew film: vapour exchange with the wall
      const k = P.filmRate * (s.fanOn ? P.fanFilmFactor : 1);
      let dm = k * (h.vapourPressure - svp(s.wallTemp)) * dt;
      if (dm < 0) dm = Math.max(dm, -s.film);
      s.film += dm;
      const pFilm = (dm / dt) * P.condensationHeat;
      if (s.breath > 0) {
        // breath clears above the dew point, more slowly below it
        const tau = s.wallTemp > h.dewPoint ? P.breathTau : P.breathTau * 10;
        s.breath *= Math.exp(-dt / tau);
        if (s.breath < 1e-7) s.breath = 0;
      }

      // ice melts at 0 °C
      let qIce = 0;
      let melted = 0;
      if (s.pieces.length > 0) {
        const f = 1 / P.stillMeltFactor + (1 - 1 / P.stillMeltFactor) * stirred;
        for (const p of s.pieces) {
          const q = P.meltCoefRef * Math.pow(p.mass / 0.002, 2 / 3) * f * Math.max(0, s.waterTemp);
          let dq = q * dt;
          let dmi = dq / 3.34e5;
          if (dmi > p.mass) {
            dq *= p.mass / dmi;
            dmi = p.mass;
          }
          p.mass -= dmi;
          melted += dmi;
          qIce += dq;
        }
        s.pieces = s.pieces.filter((p) => p.mass > 1e-9);
      }

      const loss = h.lossCoefficient * (s.fanOn ? P.fanLossFactor : 1) * (s.waterTemp - room);
      const C = this.heatCapacity;
      s.waterTemp += ((-loss + pFilm) * dt - qIce) / C;
      if (melted > 0) {
        s.waterTemp = (s.waterTemp * C) / (C + melted * S_WATER);
        s.waterMass += melted;
      }
      if (log.minTemp === null || s.waterTemp < log.minTemp) log.minTemp = s.waterTemp;
      log.energy.toIce += qIce;
      log.energy.fromRoom -= loss * dt;
      log.energy.fromFilm += pFilm * dt;

      // the moments the film becomes visible and clears again
      const visible = this.filmVisible;
      if (visible && !this.wasVisible && log.appearT === null) {
        log.appearT = s.t + dt;
        log.appearTemp = s.waterTemp;
      }
      if (!visible && this.wasVisible && log.appearT !== null && log.clearT === null) {
        log.clearT = s.t + dt;
        log.clearTemp = s.waterTemp;
      }
      this.wasVisible = visible;
    }
    s.t += dt;
  }

  /** Mistakes visible from this trial's apparatus state (the game adds reading mistakes). */
  mistakes(): MistakeTag[] {
    const out: MistakeTag[] = [];
    const log = this.state.log;
    if (log.tooFast > 0) out.push('ice_too_fast');
    if (log.longestStirGap > P.poorStirringGap) out.push('poor_stirring');
    if (log.fanSeconds > P.fanTagS) out.push('fan_on');
    return out;
  }

  snapshot(): DewSnapshot {
    return { state: structuredClone(this.state) };
  }
  restore(snap: DewSnapshot): void {
    Object.assign(this.state, structuredClone(snap.state));
    this.wasVisible = this.filmVisible;
  }
}
