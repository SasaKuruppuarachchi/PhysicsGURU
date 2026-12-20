/**
 * Lumped heat model of the latent-heat-of-vaporisation experiment (teacher's sheet 29): water in
 * a small copper calorimeter is cooled in an ice container to about 5 °C below the room, put on
 * wooden wedges in a jacket, and dry steam from a generator, through a steam trap, is jetted onto
 * its surface until it is about 5 °C above the room. Explicit Euler on a fixed step DT.
 *
 * Calorimeter + water (θ), with C = m_w·S_w + m_c·S_c:
 *   C·dθ/dt = ṁ_s·[L + S_w·(100 − θ)] + ṁ_wet·S_w·(100 − θ) − h·(θ − T_room) − P_evap + P_dew
 *             (+ the burner's radiant heat when the screen is missing)
 * The steam and the water it carries join the water (mixing keeps the heat). Water carried with
 * the steam (a cold tube, boiling over) and drops that fall from the jet tip bring no latent
 * heat: the sheet's "water mixed with steam", which makes L low. A jet held too high blows the
 * steam off the surface (some of it escapes) and throws water out: m₃ low, L high.
 * The steam heats the top first: layering mixes slowly unless stirred, and the thermometer's
 * bulb, in the middle, reads below the mean while it lasts.
 *
 * Pure TypeScript: no React, no three.js. Rendering only reads `state`.
 */

import { DT } from './params';
import { STEAM_PARAMS as P } from './steamParams';
import { createRng } from './rng';
import { DENSITY_WATER, S_COPPER_CALORIMETER, S_WATER } from './materials';
import { dewPoint } from './environment';
import {
  freshGenerator,
  GEN_PARAMS,
  isBoilingOver,
  isSteady,
  stepGenerator,
  type GenFlame,
  type GenState,
} from './steamGenerator';
import type { MistakeTag } from './mistakes';

export interface SteamLabConfig {
  seed: number;
  /** calorimeter specific heat capacity, J kg⁻¹ K⁻¹ (default copper 385) */
  calorimeterS?: number;
  /** simulation step, s (tests use a smaller one for the convergence check) */
  dt?: number;
}

/** Values hidden from the student, fixed for one attempt. */
export interface SteamHidden {
  roomTemp: number;
  humidity: number;
  dewPoint: number;
  calorimeterMass: number;
  calorimeterS: number;
  lossCoefficient: number;
  latentHeat: number;
}

/** Where the calorimeter is: on the bench (or balance), in the ice container, in the jacket. */
export type CalPlace = 'bench' | 'ice' | 'jacket';

/** Where the jet tip is, for the words on screen. */
export type JetZone = 'away' | 'high' | 'scatter' | 'surface' | 'under';

/** What happened in the current trial (scoring and mistake tags). */
export interface SteamTrialLog {
  /** when steam first reached the water, s */
  steamStartT: number | null;
  /** θ then (the true θ₁) */
  tempAtSteam: number | null;
  supportsAtSteam: boolean;
  screenAtSteam: boolean;
  /** dry steam condensed in the water, g */
  steamIn: number;
  /** water carried in with the steam, g */
  wetIn: number;
  /** drops from the jet tip that fell in, and their water (with a tip under the water), g */
  dropsIn: number;
  dropWater: number;
  wipes: number;
  /** water thrown out by a scattering jet, g */
  sprayLost: number;
  scatterS: number;
  evaporated: number;
  longestStirGap: number;
  boilOverS: number;
  /** highest θ and thermometer bulb since the steam started, °C (the true θ₂) */
  maxTemp: number | null;
  maxThermo: number | null;
  maxThermoT: number | null;
  dewMax: number;
  /** energy since the steam started, J */
  energy: { fromSteam: number; fromWet: number; fromRoom: number; fromDew: number; toEvap: number };
}

export interface SteamState {
  t: number;
  /** 0-based trial number */
  trial: number;
  gen: GenState;
  place: CalPlace;
  supports: boolean;
  screen: boolean;
  /** water in the calorimeter, kg */
  waterMass: number;
  /** mean water temperature θ, °C */
  waterTemp: number;
  /** top minus middle of the water, °C */
  layer: number;
  /** the thermometer's bulb, °C */
  thermo: number;
  /** tap water for this trial, °C */
  tapTemp: number;
  /** jet tip above the water surface, m (negative: under it) */
  jet: number;
  /** water on the jet tip, g */
  drop: number;
  dewMass: number;
  lastStirT: number;
  lastWipeT: number;
  log: SteamTrialLog;
}

export interface SteamSnapshot {
  state: SteamState;
}

function emptyLog(): SteamTrialLog {
  return {
    steamStartT: null,
    tempAtSteam: null,
    supportsAtSteam: true,
    screenAtSteam: true,
    steamIn: 0,
    wetIn: 0,
    dropsIn: 0,
    dropWater: 0,
    wipes: 0,
    sprayLost: 0,
    scatterS: 0,
    evaporated: 0,
    longestStirGap: 0,
    boilOverS: 0,
    maxTemp: null,
    maxThermo: null,
    maxThermoT: null,
    dewMax: 0,
    energy: { fromSteam: 0, fromWet: 0, fromRoom: 0, fromDew: 0, toEvap: 0 },
  };
}

const AREA = (Math.PI * P.innerDiameter * P.innerDiameter) / 4;

export class SteamLab {
  readonly hidden: SteamHidden;
  readonly state: SteamState;
  readonly dt: number;
  private readonly seed: number;

  constructor(cfg: SteamLabConfig) {
    this.dt = cfg.dt ?? DT;
    this.seed = cfg.seed;
    const r = createRng(cfg.seed).fork('steam-params');
    const roomTemp = r.uniform(
      P.roomTemp.mean - P.roomTemp.spread,
      P.roomTemp.mean + P.roomTemp.spread,
    );
    const humidity = r.uniform(P.humidity[0], P.humidity[1]);
    this.hidden = {
      roomTemp,
      humidity,
      dewPoint: dewPoint(roomTemp, humidity),
      calorimeterMass: r.uniform(P.calorimeterMass[0], P.calorimeterMass[1]),
      calorimeterS: cfg.calorimeterS ?? S_COPPER_CALORIMETER,
      lossCoefficient: r.uniform(P.lossCoefficient[0], P.lossCoefficient[1]),
      latentHeat: P.latentHeat,
    };
    this.state = {
      t: 0,
      trial: 0,
      gen: freshGenerator(roomTemp),
      place: 'bench',
      supports: true,
      screen: true,
      waterMass: 0,
      waterTemp: roomTemp,
      layer: 0,
      thermo: roomTemp,
      tapTemp: roomTemp,
      jet: P.jetStart,
      drop: 0,
      dewMass: 0,
      lastStirT: 0,
      lastWipeT: 0,
      log: emptyLog(),
    };
    this.drawTrial(0);
  }

  /** This trial's tap water (deterministic per seed and trial). */
  private drawTrial(trial: number): void {
    const r = createRng(this.seed).fork(`steam-trial-${trial}`);
    this.state.tapTemp = this.hidden.roomTemp - r.uniform(P.tapBelowRoom[0], P.tapBelowRoom[1]);
  }

  // ---------- geometry ----------

  /** Water level above the inner bottom, m. */
  waterLevel(): number {
    return this.state.waterMass / DENSITY_WATER / AREA;
  }
  /** Gap between the water and the rim, m. */
  rimGap(): number {
    return P.innerHeight - this.waterLevel();
  }
  /** Water mass that leaves `gap` below the rim, kg. */
  waterMassForGap(gap: number): number {
    return (P.innerHeight - gap) * AREA * DENSITY_WATER;
  }

  // ---------- what a perfect balance would show, kg ----------

  get massEmptyCalorimeter(): number {
    return this.hidden.calorimeterMass;
  }
  /** calorimeter + water + dew on the wall */
  get massTotal(): number {
    return this.hidden.calorimeterMass + this.state.waterMass + this.state.dewMass;
  }

  get heatCapacity(): number {
    return this.state.waterMass * S_WATER + this.hidden.calorimeterMass * this.hidden.calorimeterS;
  }

  get steady(): boolean {
    return isSteady(this.state.gen);
  }
  get boilingOver(): boolean {
    return isBoilingOver(this.state.gen);
  }

  /** Where the jet tip is. */
  jetZone(): JetZone {
    const j = this.state.jet;
    if (this.state.place !== 'jacket') return 'away';
    if (j < 0) return 'under';
    if (j <= P.jetScatterAbove) return 'surface';
    if (j < P.jetReach) return 'scatter';
    return 'high';
  }

  /** Share of the steam blown off the surface at the jet's height. */
  scatterShare(): number {
    const j = this.state.jet;
    if (j <= P.jetScatterAbove) return 0;
    return Math.min(1, (j - P.jetScatterAbove) / P.jetScatterSpan);
  }

  /** Steam reaches the water. */
  get steaming(): boolean {
    return this.state.place === 'jacket' && this.state.jet < P.jetReach && this.state.gen.rate > 0;
  }

  // ---------- actions ----------

  setFlame(f: GenFlame): void {
    this.state.gen.flame = f;
  }
  setSupports(on: boolean): void {
    this.state.supports = on;
  }
  setScreen(on: boolean): void {
    this.state.screen = on;
  }
  /** Move the calorimeter; in the jacket the jet starts raised above the water. */
  setPlace(p: CalPlace): void {
    if (p === this.state.place) return;
    this.state.place = p;
    this.state.jet = P.jetStart;
  }
  setJet(h: number): void {
    this.state.jet = Math.max(P.jetMin, Math.min(P.jetStart, h));
  }
  /** Pour tap water, kg. */
  pourWater(mass: number): void {
    const s = this.state;
    // at the brim the rest runs over the side: the can holds no more than it holds
    mass = Math.min(mass, this.waterMassForGap(0) - s.waterMass);
    if (mass <= 0) return;
    const C = this.heatCapacity;
    const total = s.waterMass + mass;
    s.waterTemp =
      s.waterMass > 0
        ? (C * s.waterTemp + mass * S_WATER * s.tapTemp) / (C + mass * S_WATER)
        : s.tapTemp;
    s.waterMass = total;
  }
  removeWater(mass: number): void {
    this.state.waterMass = Math.max(0, this.state.waterMass - mass);
  }
  stir(): void {
    this.state.lastStirT = this.state.t;
  }
  /** Wipe the jet tip with the filter paper on the wire. */
  wipe(): void {
    this.state.drop = 0;
    this.state.lastWipeT = this.state.t;
    this.state.log.wipes++;
  }

  /** The next trial: the calorimeter emptied and dried, back on the bench at room temperature. */
  newTrial(): void {
    const s = this.state;
    s.trial++;
    s.waterMass = 0;
    s.waterTemp = this.hidden.roomTemp;
    s.thermo = this.hidden.roomTemp;
    s.layer = 0;
    s.place = 'bench';
    s.jet = P.jetStart;
    s.drop = 0;
    s.dewMass = 0;
    s.log = emptyLog();
    this.drawTrial(s.trial);
  }

  advance(seconds: number): void {
    const n = Math.round(seconds / this.dt);
    for (let i = 0; i < n; i++) this.step();
  }

  /** Add water at `temp` (kg) with `latent` J/kg given up on joining: keeps the heat. */
  private join(mass: number, temp: number, latent: number): number {
    if (mass <= 0) return 0;
    const s = this.state;
    const C = this.heatCapacity;
    const q = mass * (latent + S_WATER * (temp - s.waterTemp));
    s.waterTemp += q / (C + mass * S_WATER);
    s.waterMass += mass;
    return q;
  }

  step(): void {
    const s = this.state;
    const h = this.hidden;
    const log = s.log;
    const dt = this.dt;
    const room = h.roomTemp;
    const wasRate = s.gen.rate;
    const out = stepGenerator(s.gen, dt, room);
    const T_steam = P.steamTemp;

    // ---- steam at the jet ----
    let qSteam = 0;
    const reach = s.place === 'jacket' && s.jet < P.jetReach && s.waterMass > 0;
    if (reach && out.steam + out.water > 0) {
      const kept = 1 - this.scatterShare();
      if (log.steamStartT === null) {
        log.steamStartT = s.t;
        log.tempAtSteam = s.waterTemp;
        log.supportsAtSteam = s.supports;
        log.screenAtSteam = s.screen;
        log.maxTemp = s.waterTemp;
        log.maxThermo = s.thermo;
        log.maxThermoT = s.t;
      }
      const dry = (out.steam / 1000) * kept;
      const wet = (out.water / 1000) * kept;
      const q1 = this.join(dry, T_steam, h.latentHeat);
      const q2 = this.join(wet, T_steam, 0);
      qSteam = q1 + q2;
      log.steamIn += dry * 1000;
      log.wetIn += wet * 1000;
      log.energy.fromSteam += q1;
      log.energy.fromWet += q2;
      const scatter = this.scatterShare();
      if (scatter > 0) {
        log.scatterS += dt;
        const lost = Math.min(s.waterMass, (P.scatterSprayGs * scatter * dt) / 1000);
        s.waterMass -= lost;
        log.sprayLost += lost * 1000;
      }
      const sinceStir = s.t - Math.max(s.lastStirT, log.steamStartT);
      log.longestStirGap = Math.max(log.longestStirGap, sinceStir);
    }
    // the generator boiling over counts at any time of the trial, not only while steaming
    if (isBoilingOver(s.gen)) log.boilOverS += dt;

    // ---- the drop on the jet tip ----
    if (wasRate > 0 || s.gen.rate > 0) {
      const grow = P.dripGs * Math.min(1.5, s.gen.rate / GEN_PARAMS.rateGs.gentle) * dt;
      if (reach && s.jet < 0) {
        // the tip is under the water: what condenses in it runs straight in
        this.join(grow / 1000, T_steam, 0);
        log.dropWater += grow;
      } else {
        s.drop += grow;
        if (s.drop >= P.dropGrams) {
          if (reach) {
            this.join(s.drop / 1000, T_steam, 0);
            log.dropsIn++;
            log.dropWater += s.drop;
          }
          s.drop = 0;
        }
      }
    }

    // ---- the room, the ice, evaporation, dew ----
    if (s.waterMass > 0) {
      const C = this.heatCapacity;
      let pLoss: number;
      let pDew = 0;
      let pEvap = 0;
      if (s.place === 'ice') {
        pLoss = P.iceCoefficient * (s.waterTemp - P.iceTemp);
      } else {
        const k = h.lossCoefficient * (s.place === 'jacket' && s.supports ? 1 : P.noSupportsFactor);
        pLoss = k * (s.waterTemp - room);
        if (!s.screen && s.gen.flame !== 'off') pLoss -= P.radiantNoScreen;
        pEvap = Math.max(0, P.evapCoefficient * (s.waterTemp - room + P.evapOffset));
        if (s.waterTemp < h.dewPoint) {
          const rate = P.dewRate * (h.dewPoint - s.waterTemp);
          s.dewMass += rate * dt;
          pDew = rate * P.condensationHeat;
        } else if (s.dewMass > 0) {
          const rate = Math.min(s.dewMass / dt, P.dewRate * (s.waterTemp - h.dewPoint));
          s.dewMass -= rate * dt;
          pDew = -rate * P.condensationHeat;
        }
      }
      log.dewMax = Math.max(log.dewMax, s.dewMass);
      s.waterTemp += ((-pLoss - pEvap + pDew) * dt) / C;
      const evap = (pEvap / P.condensationHeat) * dt;
      s.waterMass = Math.max(0, s.waterMass - evap);
      log.evaporated += evap * 1000;
      if (log.steamStartT !== null) {
        log.energy.fromRoom -= pLoss * dt;
        log.energy.fromDew += pDew * dt;
        log.energy.toEvap += pEvap * dt;
      }
    }

    // ---- layering and the thermometer ----
    const stirred = Math.exp(-(s.t - s.lastStirT) / P.stirDecayTau);
    const tau = P.layerTau.still + (P.layerTau.stirred - P.layerTau.still) * stirred;
    s.layer += P.layerPerJ * qSteam - (s.layer / tau) * dt;
    const bulb = s.waterMass > 0 ? s.waterTemp - P.thermoLayerShare * s.layer : room;
    s.thermo += ((bulb - s.thermo) / P.thermoTau) * dt;

    s.t += dt;
    if (log.steamStartT !== null) {
      if (log.maxTemp === null || s.waterTemp > log.maxTemp) log.maxTemp = s.waterTemp;
      if (log.maxThermo === null || s.thermo > log.maxThermo) {
        log.maxThermo = s.thermo;
        log.maxThermoT = s.t;
      }
    }
  }

  /** Mistakes visible from this trial's apparatus state (the game adds reading mistakes). */
  mistakes(): MistakeTag[] {
    const log = this.state.log;
    const tags: MistakeTag[] = [];
    // a boil-over counts whenever it happens, also before the steam goes in (round 11)
    if (log.boilOverS > 0) tags.push('boil_over');
    if (log.steamStartT === null) return tags;
    if (!log.supportsAtSteam) tags.push('missing_supports');
    if (!log.screenAtSteam) tags.push('missing_screen');
    if (log.wetIn > P.wetTagShare * Math.max(log.steamIn, 0.5)) tags.push('wet_steam');
    if (log.dropWater > 0.02) tags.push('jet_drops');
    if (log.scatterS > P.scatterTagS) tags.push('splash');
    if (log.longestStirGap > P.poorStirringGap) tags.push('poor_stirring');
    if (log.tempAtSteam !== null && log.maxTemp !== null) {
      const room = this.hidden.roomTemp;
      const below = room - log.tempAtSteam;
      const above = log.maxTemp - room;
      if (Math.abs(above - below) > P.unbalancedTagC) tags.push('unbalanced_range');
    }
    return tags;
  }

  /** Dew on the wall now would add to m₃. */
  get wallWet(): boolean {
    return this.state.dewMass > P.dewTagMass;
  }

  snapshot(): SteamSnapshot {
    return { state: structuredClone(this.state) };
  }

  restore(snap: SteamSnapshot): void {
    const trial = this.state.trial;
    Object.assign(this.state, structuredClone(snap.state));
    if (this.state.trial !== trial) this.drawTrial(this.state.trial);
  }
}
