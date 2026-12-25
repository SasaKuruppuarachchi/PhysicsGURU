/**
 * Lumped model of the method-of-cooling lab (teacher's sheet 27): a polished copper calorimeter
 * with lid and stirrer, hanging in front of a fan, filled with hot water and then with the same
 * volume of hot liquid. Explicit Euler on a fixed step DT.
 *
 * Contents + calorimeter (mean θ), C = m·S_c + m_x·S_x:
 *   C·dθ/dt = −K_c·(θ_w − θ_R) − εσA_r·(T_w⁴ − T_R⁴) − K_b·(θ − θ_R) − P_evap
 *   K_c = h_fan·[A_side·(f + (1 − f)·s_dry) + 2·A_end·s_end]      (f = fill depth / height)
 * θ_w is the wall's temperature: below the mean when the contents are not stirred (the layers
 * near the wall cool first). The thermometer's bulb, in the middle, reads θ + δ, and the wall is
 * at θ − δ; δ relaxes to a·(θ − θ_R) without stirring and to 0 with it.
 * Evaporation (water, lid off) takes P_evap = e·(θ − θ_R) and its mass, at L_v per kg.
 *
 * The sheet's method needs the same loss at the same temperature in both runs: same surface,
 * same fan, same fill. Each of those, changed, is a mistake the model makes visible.
 *
 * Pure TypeScript: no React, no three.js. Rendering only reads `state`.
 */

import { DT } from './params';
import { COOL_PARAMS as P } from './coolParams';
import { createRng } from './rng';
import { S_WATER, DENSITY_WATER } from './materials';
import { roundTo } from './instruments';
import type { MistakeTag } from './mistakes';

const SIGMA = 5.670374e-8;
const K0 = 273.15;

export type Contents = 'none' | 'water' | 'liquid';

export interface CoolConfig {
  seed: number;
  dt?: number;
  /** chosen instead of drawn from the seed ("What if?", D94) */
  hidden?: Partial<CoolHidden>;
}

export interface CoolHidden {
  roomStart: number;
  /** °C per second */
  roomDrift: number;
  calorimeterMass: number;
  liquidS: number;
  /** the fill mark's depth from the bottom, m */
  markDepth: number;
  pourTemp: { water: number; liquid: number };
  /** another surface than the polished copper of COOL_PARAMS ("What if?", D94) */
  emissivity?: number;
}

/** What happened while one content cooled (for mistakes and the energy check). */
export interface CoolRunLog {
  kind: Contents;
  /** fill depth / height */
  fill: number;
  pourTemp: number;
  /** the fan's lowest and highest speed while cooling */
  fanMin: number;
  fanMax: number;
  lidOffS: number;
  /** the longest time without stirring, s */
  longestStill: number;
  stillS: number;
  standingS: number;
  /** heat lost, J, by convection, radiation, the bench and evaporation */
  energy: { convection: number; radiation: number; bench: number; evaporation: number };
  evaporated: number;
}

export interface CoolState {
  t: number;
  contents: Contents;
  /** mass of the contents, kg */
  mass: number;
  /** mean temperature of contents + calorimeter, °C */
  temp: number;
  /** the middle reads this much above the mean (layers, no stirring), °C */
  strata: number;
  fan: number;
  lid: boolean;
  stirring: boolean;
  hanging: boolean;
  /** time since the stirring stopped, s */
  stillFor: number;
  log: CoolRunLog | null;
}

export interface CoolSnapshot {
  state: CoolState;
}

export class CoolLab {
  readonly hidden: CoolHidden;
  readonly state: CoolState;
  readonly dt: number;

  constructor(cfg: CoolConfig) {
    this.dt = cfg.dt ?? DT;
    const r = createRng(cfg.seed).fork('cool-params');
    const roomStart = r.uniform(
      P.roomTemp.mean - P.roomTemp.spread,
      P.roomTemp.mean + P.roomTemp.spread,
    );
    this.hidden = {
      roomStart,
      roomDrift: r.uniform(P.roomDriftPerHour[0], P.roomDriftPerHour[1]) / 3600,
      calorimeterMass: r.uniform(P.calorimeterMass[0], P.calorimeterMass[1]),
      liquidS: r.uniform(P.liquidS[0], P.liquidS[1]),
      markDepth: P.height - r.uniform(P.markBelowRim[0], P.markBelowRim[1]),
      pourTemp: {
        water: r.uniform(P.pourTemp[0], P.pourTemp[1]),
        liquid: r.uniform(P.pourTemp[0], P.pourTemp[1]),
      },
      ...cfg.hidden,
    };
    this.state = {
      t: 0,
      contents: 'none',
      mass: 0,
      temp: this.hidden.roomStart,
      strata: 0,
      fan: 0,
      lid: true,
      stirring: false,
      hanging: true,
      stillFor: 0,
      log: null,
    };
  }

  // ---------- geometry and masses ----------

  get area(): { side: number; end: number } {
    return { side: 2 * Math.PI * P.radius * P.height, end: Math.PI * P.radius * P.radius };
  }

  densityOf(kind: Contents): number {
    return kind === 'water' ? DENSITY_WATER : kind === 'liquid' ? P.liquidDensity : 0;
  }

  specificHeatOf(kind: Contents): number {
    return kind === 'water' ? S_WATER : kind === 'liquid' ? this.hidden.liquidS : 0;
  }

  /** depth of the contents, m */
  get depth(): number {
    const rho = this.densityOf(this.state.contents);
    return rho > 0 ? this.state.mass / (rho * this.area.end) : 0;
  }

  /** depth as a share of the calorimeter's height (0..1) */
  get fill(): number {
    return Math.min(1, this.depth / P.height);
  }

  get roomTemp(): number {
    return this.hidden.roomStart + this.hidden.roomDrift * this.state.t;
  }

  /** calorimeter with stirrer and lid, kg (what the balance shows when it is empty and dry) */
  get massEmpty(): number {
    return this.hidden.calorimeterMass;
  }

  get massTotal(): number {
    return this.hidden.calorimeterMass + this.state.mass;
  }

  get heatCapacity(): number {
    return (
      this.hidden.calorimeterMass * P.calorimeterS +
      this.state.mass * this.specificHeatOf(this.state.contents)
    );
  }

  /** what the thermometer in the middle shows (true, before reading to a division) */
  get thermometerTemp(): number {
    return this.state.temp + this.state.strata;
  }

  /** a careful reading: the nearest 0.2 °C division */
  readThermometer(): number {
    const th = P.thermometer;
    return roundTo(Math.min(th.max, Math.max(th.min, this.thermometerTemp)), th.division);
  }

  /** the convective conductance at the present fill and fan, W/K */
  get convectiveConductance(): number {
    const a = this.area;
    const f = this.fill;
    const eff = a.side * (f + (1 - f) * P.dryWallShare) + 2 * a.end * P.endShare;
    return (P.fanH[this.state.fan] ?? 0) * eff;
  }

  // ---------- actions ----------

  /** Pour hot water or hot liquid in, to a depth (m) from the bottom (see `pourIn`). */
  pour(kind: Exclude<Contents, 'none'>, depth: number): void {
    const d = Math.max(0, Math.min(P.height, depth));
    const want = this.densityOf(kind) * this.area.end * d;
    this.pourIn(kind, want - (this.state.contents === kind ? this.state.mass : 0));
  }

  /** Pour this mass (kg) of hot water or hot liquid in, at its pour temperature. The first pour
   * into the empty calorimeter starts a new run log. */
  pourIn(kind: Exclude<Contents, 'none'>, mass: number): void {
    const s = this.state;
    if (s.contents !== 'none' && s.contents !== kind) return;
    const cap = this.densityOf(kind) * this.area.end * P.height;
    const add = Math.max(0, Math.min(mass, cap - (s.contents === kind ? s.mass : 0)));
    if (add <= 0) return;
    const pourT = this.hidden.pourTemp[kind];
    if (s.contents === 'none') {
      s.contents = kind;
      s.mass = 0;
      s.strata = 0;
      s.log = {
        kind,
        fill: 0,
        pourTemp: pourT,
        fanMin: s.fan,
        fanMax: s.fan,
        lidOffS: 0,
        longestStill: 0,
        stillS: 0,
        standingS: 0,
        energy: { convection: 0, radiation: 0, bench: 0, evaporation: 0 },
        evaporated: 0,
      };
    }
    // the copper and what is already in take the new liquid's heat at once (a thin wall)
    const before = this.heatCapacity;
    const cx = add * this.specificHeatOf(kind);
    s.temp = (before * s.temp + cx * pourT) / (before + cx);
    s.mass += add;
    if (s.log) s.log.fill = this.fill;
  }

  /** Pour a little out (kg): too much was poured in. */
  pourOut(mass: number): void {
    const s = this.state;
    if (s.contents === 'none') return;
    s.mass = Math.max(0, s.mass - Math.max(0, mass));
    if (s.log) s.log.fill = this.fill;
  }

  /** Pour the contents away; the calorimeter is dried and comes back to room temperature. */
  empty(): void {
    this.state.contents = 'none';
    this.state.mass = 0;
    this.state.temp = this.roomTemp;
    this.state.strata = 0;
  }

  setFan(speed: number): void {
    this.state.fan = Math.max(0, Math.min(P.fanH.length - 1, Math.round(speed)));
    const log = this.state.log;
    if (log && this.state.contents !== 'none') {
      log.fanMin = Math.min(log.fanMin, this.state.fan);
      log.fanMax = Math.max(log.fanMax, this.state.fan);
    }
  }

  setLid(on: boolean): void {
    this.state.lid = on;
  }

  setStirring(on: boolean): void {
    this.state.stirring = on;
    if (on) this.state.stillFor = 0;
  }

  setHanging(on: boolean): void {
    this.state.hanging = on;
  }

  // ---------- time ----------

  advance(seconds: number): void {
    const n = Math.round(seconds / this.dt);
    for (let i = 0; i < n; i++) this.step();
  }

  step(): void {
    const s = this.state;
    const dt = this.dt;
    const room = this.roomTemp;
    s.t += dt;
    if (s.contents === 'none') {
      s.temp = room;
      return;
    }
    const excess = s.temp - room;
    // layers: the middle runs warm, the wall cool, without stirring
    const a = s.contents === 'water' ? P.strataWater : P.strataLiquid;
    const target = s.stirring ? 0 : a * excess;
    s.strata += ((target - s.strata) * dt) / P.strataTau;
    const wall = s.temp - s.strata;
    const conv = this.convectiveConductance * (wall - room);
    const ar = 2 * Math.PI * P.radius * P.height + 2 * Math.PI * P.radius * P.radius;
    const rad =
      (this.hidden.emissivity ?? P.emissivity) * SIGMA * ar * ((wall + K0) ** 4 - (room + K0) ** 4);
    const bench = s.hanging ? 0 : P.benchConductance * excess;
    const e =
      (s.lid ? P.evapLidOn : P.evapLidOff) * (s.contents === 'water' ? 1 : P.liquidEvapShare);
    const evap = Math.max(0, e * excess);
    const loss = conv + rad + bench + evap;
    s.temp -= (loss * dt) / this.heatCapacity;
    if (s.contents === 'water') s.mass = Math.max(0, s.mass - (evap * dt) / P.latentVap);
    // the log
    const log = s.log;
    if (log) {
      log.energy.convection += conv * dt;
      log.energy.radiation += rad * dt;
      log.energy.bench += bench * dt;
      log.energy.evaporation += evap * dt;
      if (s.contents === 'water') log.evaporated += (evap * dt) / P.latentVap;
      if (!s.lid) log.lidOffS += dt;
      if (!s.hanging) log.standingS += dt;
      if (!s.stirring) {
        s.stillFor += dt;
        log.stillS += dt;
        log.longestStill = Math.max(log.longestStill, s.stillFor);
      }
    }
  }

  /** Mistakes seen in one run's log (the comparison between runs is in `compareRuns`). */
  mistakesOf(log: CoolRunLog): MistakeTag[] {
    const out: MistakeTag[] = [];
    if (log.lidOffS > P.tags.lidOffS) out.push('lid_off');
    if (log.longestStill > P.tags.stirGapS) out.push('poor_stirring');
    if (log.standingS > 0) out.push('not_hanging');
    return out;
  }

  snapshot(): CoolSnapshot {
    return { state: structuredClone(this.state) };
  }

  restore(snap: CoolSnapshot): void {
    Object.assign(this.state, structuredClone(snap.state));
  }
}

/** Mistakes between the water run and the liquid run: the sheet's "same conditions". */
export function compareRuns(water: CoolRunLog, liquid: CoolRunLog): MistakeTag[] {
  const out: MistakeTag[] = [];
  if (Math.abs(water.fill - liquid.fill) > P.tags.unequalFill) out.push('unequal_volume');
  if (
    water.fanMin !== water.fanMax ||
    liquid.fanMin !== liquid.fanMax ||
    water.fanMin !== liquid.fanMin
  )
    out.push('fan_changed');
  if (water.fanMax === 0 || liquid.fanMax === 0) out.push('fan_off');
  return out;
}
