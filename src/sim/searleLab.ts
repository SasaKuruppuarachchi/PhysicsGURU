/**
 * Searle's method for the thermal conductivity k of a metal (teacher's sheet 31). Explicit
 * finite differences on a fixed step DT.
 *
 * A lagged copper rod: one end in a steam chamber fed by the shared steam generator, the other
 * end wound with a coil through which water flows from a constant-level tank. Thermometers T₁
 * and T₂ sit in holes in the rod, d apart; T₃ and T₄ in the coil's outlet and inlet.
 *
 * Rod, nodes i = 0 … N−1 along x (node 0 at the chamber's face), each of heat capacity ρ·c·A·dx:
 *   C·dTᵢ/dt = kA/dx·(Tᵢ₋₁ − 2Tᵢ + Tᵢ₊₁) − h_lag·dx·(Tᵢ − T_room) − gᵢ·(Tᵢ − T_w)
 *   node 0 also takes G_ch·(T_ch − T₀) from the chamber; the far end is closed.
 * The coil (gᵢ on its nodes, Σgᵢ = G) passes P_w to the water flowing at ṁ from T₄ (tap) to
 *   T₃ = T₄ + P_w/(ṁ·S_w), with the coil's mean water temperature (T₃ + T₄)/2.
 * The chamber: C_ch·dT_ch/dt = ṁ_steam·L − G_ch·(T_ch − T₀) − loss, held at 100 °C while the
 * steam is more than enough (the spare steam leaves at the bottom: "outgoing steam").
 * Flow ṁ = c·√h for the head h of the tank's level over the inlet; without the tank's supply
 * the level, and so the flow, falls.
 * Thermometers follow first order. In the rod without mercury in the holes they are slower and
 * read a share of (T − room) low (sheet note 10).
 *
 * In the steady state the heat conducted past T₁ and T₂, kA(θ₁ − θ₂)/d, equals what the water
 * carries away, ṁS_w(θ₃ − θ₄), apart from the small lagging loss between the holes and the coil
 * (k comes out about 1 % low).
 *
 * Pure TypeScript: no React, no three.js. Rendering only reads `state`.
 */

import { DT } from './params';
import { SEARLE_PARAMS as P } from './searleParams';
import { createRng } from './rng';
import { S_WATER } from './materials';
import { freshGenerator, stepGenerator, type GenFlame, type GenState } from './steamGenerator';
import { stopwatchElapsed, type Stopwatch } from './instruments';
import type { MistakeTag } from './mistakes';

export interface SearleLabConfig {
  seed: number;
  /** simulation step, s (tests use a smaller one for the convergence check) */
  dt?: number;
  /** rod nodes (the convergence test uses more) */
  nodes?: number;
}

export type ThermoId = 't1' | 't2' | 't3' | 't4';
export const THERMO_IDS: readonly ThermoId[] = ['t1', 't2', 't3', 't4'];

export interface SearleHidden {
  roomTemp: number;
  conductivity: number;
  /** mean diameter, m */
  diameter: number;
  /** the diameter at the four places the sheet measures it, m */
  diameters: [number, number, number, number];
  /** spacing of the holes, m */
  holeSpacing: number;
  beakerMass: number;
}

export interface SearleLog {
  /** worst trend of a thermometer (K/s) when the occasion's readings were taken */
  driftAtRead: number | null;
  /** head at the start and the lowest while collecting, m */
  headAtStart: number | null;
  headMin: number | null;
  /** energy check: heat from the chamber into the rod, into the water, lost by the lagging, J */
  energy: { fromChamber: number; toWater: number; toLagging: number };
}

export interface SearleState {
  t: number;
  /** occasion number (0 = the first) */
  trial: number;
  gen: GenState;
  chamberT: number;
  /** spare steam leaving the chamber, g/s */
  vent: number;
  /** rod temperatures, °C, node 0 at the chamber */
  rod: number[];
  /** mercury in the holes of T₁ and T₂ */
  mercury: boolean;
  /** the tank's supply tap (keeps the level constant) */
  supply: boolean;
  /** the clip on the inlet tube is open: water flows through the coil */
  water: boolean;
  /** the tank's level above the inlet, m */
  head: number;
  /** where the tank was set (its level falls below that without the supply), m */
  headSet: number;
  /** when the head was last changed (or the occasion began), s */
  changedAt: number;
  /** flow through the coil, kg/s */
  flow: number;
  /** this occasion's tap water, °C */
  tapTemp: number;
  /** water in the coil when it is not flowing, °C */
  stillWater: number;
  /** what the thermometers show, °C */
  thermo: Record<ThermoId, number>;
  /** their smoothed trend, K/s */
  trend: Record<ThermoId, number>;
  /** the outlet over the beaker, and the stopwatch started with it */
  collecting: boolean;
  stopwatch: Stopwatch;
  /** water collected in the beaker, kg */
  collected: number;
  log: SearleLog;
}

export interface SearleSnapshot {
  state: SearleState;
}

function emptyLog(): SearleLog {
  return {
    driftAtRead: null,
    headAtStart: null,
    headMin: null,
    energy: { fromChamber: 0, toWater: 0, toLagging: 0 },
  };
}

export class SearleLab {
  readonly hidden: SearleHidden;
  readonly state: SearleState;
  readonly dt: number;
  readonly n: number;
  readonly dx: number;
  private readonly seed: number;
  /** node positions of T₁ and T₂ (fractional) and the coil's first node */
  private readonly x1: number;
  private readonly x2: number;
  private readonly coilFrom: number;

  constructor(cfg: SearleLabConfig) {
    this.dt = cfg.dt ?? DT;
    this.seed = cfg.seed;
    this.n = cfg.nodes ?? P.nodes;
    this.dx = P.length / (this.n - 1);
    const r = createRng(cfg.seed).fork('searle-params');
    const roomTemp = r.uniform(
      P.roomTemp.mean - P.roomTemp.spread,
      P.roomTemp.mean + P.roomTemp.spread,
    );
    const diameter = r.uniform(P.diameter[0], P.diameter[1]);
    const spread = () => 1 + r.uniform(-P.diameterSpread, P.diameterSpread);
    const d4: [number, number, number, number] = [
      diameter * spread(),
      diameter * spread(),
      diameter * spread(),
      diameter * spread(),
    ];
    const mean = (d4[0] + d4[1] + d4[2] + d4[3]) / 4;
    this.hidden = {
      roomTemp,
      conductivity: r.uniform(P.conductivity[0], P.conductivity[1]),
      diameter: mean,
      diameters: d4,
      holeSpacing: r.uniform(
        P.holeSpacing.mean - P.holeSpacing.spread,
        P.holeSpacing.mean + P.holeSpacing.spread,
      ),
      beakerMass: r.uniform(P.beakerMass[0], P.beakerMass[1]),
    };
    this.x1 = P.hole1 / this.dx;
    this.x2 = (P.hole1 + this.hidden.holeSpacing) / this.dx;
    this.coilFrom = Math.round((P.length - P.coilLength) / this.dx);
    const room = roomTemp;
    this.state = {
      t: 0,
      trial: 0,
      gen: freshGenerator(room),
      chamberT: room,
      vent: 0,
      rod: Array.from({ length: this.n }, () => room),
      mercury: true,
      supply: true,
      water: false,
      head: 0.025,
      headSet: 0.025,
      changedAt: 0,
      flow: 0,
      tapTemp: room,
      stillWater: room,
      thermo: { t1: room, t2: room, t3: room, t4: room },
      trend: { t1: 0, t2: 0, t3: 0, t4: 0 },
      collecting: false,
      stopwatch: { startedAt: null, stoppedAt: null },
      collected: 0,
      log: emptyLog(),
    };
    this.drawTrial(0);
  }

  /** This occasion's tap water (deterministic per seed and occasion). */
  private drawTrial(trial: number): void {
    const r = createRng(this.seed).fork(`searle-trial-${trial}`);
    this.state.tapTemp = this.hidden.roomTemp - r.uniform(P.tapBelowRoom[0], P.tapBelowRoom[1]);
  }

  // ---------- geometry and truth ----------

  get area(): number {
    return (Math.PI * this.hidden.diameter ** 2) / 4;
  }

  /** Rod temperature at fractional node x. */
  private rodAt(x: number): number {
    const i = Math.min(this.n - 2, Math.floor(x));
    const f = x - i;
    return this.state.rod[i]! * (1 - f) + this.state.rod[i + 1]! * f;
  }

  /** True temperatures at the four thermometers' bulbs. */
  trueTemps(): Record<ThermoId, number> {
    const s = this.state;
    const t3 = s.flow > 0 ? s.tapTemp + this.waterPower() / (s.flow * S_WATER) : s.stillWater;
    return {
      t1: this.rodAt(this.x1),
      t2: this.rodAt(this.x2),
      t3,
      t4: s.flow > 0 ? s.tapTemp : s.stillWater,
    };
  }

  /** Heat the coil passes to the water, W (the flowing case). */
  private waterPower(): number {
    const s = this.state;
    if (s.flow <= 0) return 0;
    const g = P.coilConductance / (this.n - this.coilFrom);
    let sum = 0;
    for (let i = this.coilFrom; i < this.n; i++) sum += g * (s.rod[i]! - s.tapTemp);
    return sum / (1 + P.coilConductance / (2 * s.flow * S_WATER));
  }

  /** k from the true steady values (what a perfect reader would get). */
  trueK(): number {
    const T = this.trueTemps();
    const s = this.state;
    return (
      (s.flow * S_WATER * (T.t3 - T.t4) * this.hidden.holeSpacing) / (this.area * (T.t1 - T.t2))
    );
  }

  /** The worst trend of the four thermometers, K/s. */
  get drift(): number {
    const tr = this.state.trend;
    return Math.max(Math.abs(tr.t1), Math.abs(tr.t2), Math.abs(tr.t3), Math.abs(tr.t4));
  }

  /** All four thermometers still, with the water flowing and steam leaving the chamber (a cold
   * rod that has not started to warm is still too). */
  get steady(): boolean {
    const s = this.state;
    const settled = s.t - s.changedAt >= P.settleS;
    return s.water && s.flow > 0 && this.venting && settled && this.drift < P.steadyRate;
  }

  /** Steam leaves the chamber's outlet: the chamber is at 100 °C. */
  get venting(): boolean {
    return this.state.vent > 1e-4;
  }

  get flowFor(): (head: number) => number {
    return (h) => P.flowCoefficient * Math.sqrt(Math.max(0, h));
  }

  /** Stopwatch time, s. */
  get elapsed(): number {
    return stopwatchElapsed(this.state.stopwatch, this.state.t);
  }

  /** Beaker with the water collected, kg. */
  get beakerTotal(): number {
    return this.hidden.beakerMass + this.state.collected;
  }

  // ---------- actions ----------

  setFlame(f: GenFlame): void {
    this.state.gen.flame = f;
  }
  setMercury(on: boolean): void {
    this.state.mercury = on;
  }
  setSupply(on: boolean): void {
    this.state.supply = on;
  }
  setWater(on: boolean): void {
    this.state.water = on;
  }
  /** Raise or lower the tank: its level is then this far above the inlet. */
  setHead(h: number): void {
    this.state.head = Math.max(P.headMin, Math.min(P.headMax, h));
    this.state.headSet = this.state.head;
    this.state.changedAt = this.state.t;
  }

  /** Swing the outlet over the beaker and start the stopwatch together (sheet step 5). */
  startCollecting(): void {
    const s = this.state;
    if (s.collecting) return;
    s.collecting = true;
    s.collected = 0;
    s.stopwatch = { startedAt: s.t, stoppedAt: null };
    s.log.headAtStart = s.head;
    s.log.headMin = s.head;
  }

  stopCollecting(): void {
    const s = this.state;
    if (!s.collecting) return;
    s.collecting = false;
    s.stopwatch = { ...s.stopwatch, stoppedAt: s.t };
  }

  /** The occasion's thermometer readings were taken now: remember how steady they were. */
  markRead(): void {
    const l = this.state.log;
    l.driftAtRead = Math.max(l.driftAtRead ?? 0, this.drift);
  }

  /** The next occasion: the beaker emptied; the rod and the flow carry on. */
  newTrial(): void {
    const s = this.state;
    s.trial++;
    s.collecting = false;
    s.collected = 0;
    s.stopwatch = { startedAt: null, stoppedAt: null };
    s.log = emptyLog();
    this.drawTrial(s.trial);
  }

  // ---------- time ----------

  advance(seconds: number): void {
    const n = Math.round(seconds / this.dt);
    for (let i = 0; i < n; i++) this.step();
  }

  step(): void {
    const s = this.state;
    const h = this.hidden;
    const dt = this.dt;
    const room = h.roomTemp;
    const k = h.conductivity;
    const A = this.area;
    const dx = this.dx;
    const n = this.n;
    const before = this.trueTemps();

    // the generator and the chamber
    const out = stepGenerator(s.gen, dt, room);
    const steamPower = ((out.steam + out.water) / 1000 / dt) * P.latentHeat;
    const intoRod = P.chamberToRod * (s.chamberT - s.rod[0]!);
    const chamberLoss = P.chamberLoss * (s.chamberT - room);
    const demand = intoRod + chamberLoss;
    if (s.chamberT >= 100 - 1e-9 && steamPower >= demand) {
      s.chamberT = 100;
      s.vent = ((steamPower - demand) / P.latentHeat) * 1000;
    } else {
      s.chamberT += ((steamPower - demand) / P.chamberHeatCapacity) * dt;
      if (s.chamberT > 100) s.chamberT = 100;
      s.vent = 0;
    }

    // the tank and the flow
    if (s.water) {
      s.flow = this.flowFor(s.head);
      if (!s.supply) s.head = Math.max(0, s.head - (s.flow / 1000 / P.tankArea) * dt);
    } else s.flow = 0;
    if (s.collecting) {
      s.collected += s.flow * dt;
      s.log.headMin = Math.min(s.log.headMin ?? s.head, s.head);
    }

    // the rod
    const C = P.density * P.specificHeat * A * dx;
    const K = (k * A) / dx;
    const g = P.coilConductance / (n - this.coilFrom);
    const pw = this.waterPower();
    const tw = s.flow > 0 ? s.tapTemp + pw / (2 * s.flow * S_WATER) : s.stillWater;
    const next = s.rod.slice();
    let toWater = 0;
    let toLag = 0;
    for (let i = 0; i < n; i++) {
      const T = s.rod[i]!;
      // end nodes carry half a cell
      const share = i === 0 || i === n - 1 ? 0.5 : 1;
      let q = 0;
      if (i > 0) q += K * (s.rod[i - 1]! - T);
      if (i < n - 1) q += K * (s.rod[i + 1]! - T);
      const lag = P.laggingLoss * dx * share * (T - room);
      q -= lag;
      toLag += lag;
      if (i === 0) q += intoRod;
      if (i >= this.coilFrom) {
        // tw is the coil's mean water temperature, so Σw = P_w while the water flows
        const w = g * (T - tw);
        q -= w;
        toWater += w;
      }
      next[i] = T + (q / (C * share)) * dt;
    }
    s.rod = next;
    if (s.flow <= 0) {
      const cw = P.coilWater * S_WATER;
      s.stillWater += (toWater / cw) * dt;
    } else s.stillWater = s.tapTemp;
    s.log.energy.fromChamber += intoRod * dt;
    s.log.energy.toWater += toWater * dt;
    s.log.energy.toLagging += toLag * dt;

    // thermometers
    const truth = this.trueTemps();
    const room0 = room;
    for (const id of THERMO_IDS) {
      let target = truth[id];
      let tau: number = P.thermoTauWater;
      if (id === 't1' || id === 't2') {
        tau = s.mercury ? P.thermoTauMercury : P.thermoTauDry;
        if (!s.mercury) target -= P.dryShortfall * (target - room0);
      }
      s.thermo[id] += ((target - s.thermo[id]) / tau) * dt;
      const rate = (truth[id] - before[id]) / dt;
      s.trend[id] += ((rate - s.trend[id]) / P.trendTau) * dt;
    }
    s.t += dt;
  }

  // ---------- record ----------

  /** What happened in the current occasion (scoring and mistake tags). */
  mistakes(): MistakeTag[] {
    const s = this.state;
    const l = s.log;
    const tags: MistakeTag[] = [];
    if (!s.mercury) tags.push('no_mercury');
    if (l.driftAtRead !== null && l.driftAtRead > 2 * P.steadyRate) tags.push('not_steady');
    if (l.headAtStart !== null && l.headMin !== null) {
      if (l.headAtStart - l.headMin > P.levelFallTag) tags.push('level_falling');
      const [lo, hi] = P.headRange;
      if (l.headAtStart < lo - P.headTagMargin || l.headAtStart > hi + P.headTagMargin)
        tags.push('head_out_of_range');
    }
    if (s.gen.log.boilOverS > 0) tags.push('boil_over');
    return tags;
  }

  snapshot(): SearleSnapshot {
    return { state: structuredClone(this.state) };
  }

  restore(snap: SearleSnapshot): void {
    Object.assign(this.state, structuredClone(snap.state));
  }
}
