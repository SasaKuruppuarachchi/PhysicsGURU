/**
 * Sheet 32 as a circuit: a dry cell (emf that falls while it delivers current, and an internal
 * resistance that rises as it warms), the tap key k, the milliammeter, R₁ = 10 Ω and the
 * 0–100 Ω rheostat in series, with the millivoltmeter across the rheostat. The student's own
 * wires make the circuit: each wire joins two terminals, and the shared nodal solver is run on
 * the nets they make, so a wrong circuit behaves wrongly (a meter the wrong way round reads
 * backwards, a voltmeter across the cell reads its terminal p.d.).
 *
 * The meters are analogue with two ranges; their needles follow the current with a damped
 * swing and stop at the ends of the scale. Fixed step, deterministic from the seed. Pure
 * TypeScript.
 */
import { createRng } from './rng';
import { solveCircuit, type CircuitElement } from './circuit';
import { netsOf, type Wire } from './wiring';
import { VI_DT, VI_PARAMS as P, VI_TERMINALS } from './viParams';
import type { MistakeTag } from './mistakes';

export type Meter = 'amm' | 'volt';

export interface ViHidden {
  /** emf and internal resistance at the start, V and Ω */
  E0: number;
  r0: number;
}

export interface ViLog {
  /** key presses, and the key held down: this stretch, the longest, in all, s */
  presses: number;
  keyOnRun: number;
  longestKeyOn: number;
  keyOnTotal: number;
  /** charge the cell has delivered, A·s */
  charge: number;
  /** presses in which a needle was driven past full scale, or backwards */
  overloads: number;
  reversed: number;
}

export interface ViState {
  t: number;
  /** emf and internal resistance now */
  E: number;
  r: number;
  wires: Wire[];
  /** rheostat slider, 0 at end A to 1 at end B */
  slider: number;
  keyDown: boolean;
  /** range index of each meter (into P.ammeterRanges / P.voltmeterRanges) */
  range: Record<Meter, number>;
  /** needles as a share of full scale, and their speeds */
  needle: Record<Meter, number>;
  needleV: Record<Meter, number>;
  /** this press has already been judged for overload and reversal, per meter */
  judged: Record<Meter, boolean>;
  log: ViLog;
}

export interface ViSnapshot {
  hidden: ViHidden;
  state: ViState;
}

export interface ViSolution {
  /** ammeter current from + to −, A; voltmeter p.d. (+ minus −), V; current out of the cell, A */
  I: number;
  V: number;
  Icell: number;
  power: { dissipated: number; delivered: number };
}

function emptyLog(): ViLog {
  return {
    presses: 0,
    keyOnRun: 0,
    longestKeyOn: 0,
    keyOnTotal: 0,
    charge: 0,
    overloads: 0,
    reversed: 0,
  };
}

/** Full scale of a meter's range, in its own unit (mA or mV). */
export function fullScale(m: Meter, range: number): number {
  return m === 'amm' ? P.ammeterRanges[range]! : P.voltmeterRanges[range]!;
}
/** Value of one division of a meter's range, mA or mV. */
export function divisionOf(m: Meter, range: number): number {
  const n = m === 'amm' ? P.ammeterDivisions[range]! : P.voltmeterDivisions[range]!;
  return fullScale(m, range) / n;
}

export class ViLab {
  readonly dt: number;
  hidden: ViHidden;
  state: ViState;

  /** `dt` only for the resolution test (default VI_DT) */
  constructor(cfg: { seed: number; dt?: number }) {
    this.dt = cfg.dt ?? VI_DT;
    const r = createRng(cfg.seed).fork('vi');
    const E0 = r.uniform(P.cellE[0], P.cellE[1]);
    const r0 = r.uniform(P.cellR[0], P.cellR[1]);
    this.hidden = { E0, r0 };
    this.state = {
      t: 0,
      E: E0,
      r: r0,
      wires: [],
      slider: 1,
      keyDown: false,
      range: { amm: 1, volt: 1 },
      needle: { amm: 0, volt: 0 },
      needleV: { amm: 0, volt: 0 },
      judged: { amm: false, volt: false },
      log: emptyLog(),
    };
  }

  // ---------- the circuit ----------

  /** Rheostat resistance between the slider and end A, and between the slider and end B, Ω. */
  rheostat(slider = this.state.slider): { AC: number; CB: number } {
    const s = Math.min(1, Math.max(0, slider));
    return {
      AC: P.rheostatMax * s + P.contactOhms,
      CB: P.rheostatMax * (1 - s) + P.contactOhms,
    };
  }

  /** The circuit the wires make, with the key down or up, at the given emf and r. */
  netlist(o: { slider?: number; keyDown?: boolean; E?: number; r?: number } = {}): {
    els: CircuitElement[];
    ground: string;
    node: (t: string) => string;
  } {
    const s = this.state;
    const nets = netsOf(VI_TERMINALS, s.wires);
    const of = new Map<string, string>();
    for (const g of nets) for (const t of g) of.set(t, g[0]!);
    const node = (t: string) => of.get(t) ?? t;
    const rh = this.rheostat(o.slider);
    const els: CircuitElement[] = [
      {
        kind: 'cell',
        id: 'cell',
        a: node('cell.+'),
        b: node('cell.-'),
        E: o.E ?? s.E,
        r: o.r ?? s.r,
      },
      { kind: 'resistor', id: 'amm', a: node('amm.+'), b: node('amm.-'), R: P.ammeterOhms },
      { kind: 'resistor', id: 'r1', a: node('r1.a'), b: node('r1.b'), R: P.R1 },
      { kind: 'resistor', id: 'rhAC', a: node('rh.A'), b: node('rh.C'), R: rh.AC },
      { kind: 'resistor', id: 'rhCB', a: node('rh.C'), b: node('rh.B'), R: rh.CB },
      { kind: 'resistor', id: 'volt', a: node('volt.+'), b: node('volt.-'), R: P.voltmeterOhms },
    ];
    if (o.keyDown ?? s.keyDown)
      els.push({ kind: 'resistor', id: 'key', a: node('key.a'), b: node('key.b'), R: P.keyOhms });
    return { els, ground: node('cell.-'), node };
  }

  /** Meter readings and the cell current for the circuit now (or with the given changes). */
  solve(o: { slider?: number; keyDown?: boolean; E?: number; r?: number } = {}): ViSolution {
    const { els, ground, node } = this.netlist(o);
    const sol = solveCircuit(els, ground);
    const v = (t: string) => sol.v.get(node(t)) ?? 0;
    return {
      I: sol.current.get('amm') ?? 0,
      V: v('volt.+') - v('volt.-'),
      Icell: -(sol.current.get('cell') ?? 0),
      power: sol.power,
    };
  }

  /** Where a needle is heading, as a share of full scale (unclamped). */
  target(m: Meter, sol: ViSolution = this.solve()): number {
    const value = m === 'amm' ? sol.I * 1000 : sol.V * 1000;
    return value / fullScale(m, this.state.range[m]);
  }

  /** What a needle shows now, mA or mV (its position times full scale). */
  indicated(m: Meter): number {
    return this.state.needle[m] * fullScale(m, this.state.range[m]);
  }

  // ---------- actions ----------

  setWires(wires: readonly Wire[]): void {
    this.state.wires = wires.map((w) => ({ ...w }));
  }
  setSlider(s: number): void {
    this.state.slider = Math.min(1, Math.max(0, s));
  }
  setRange(m: Meter, range: number): void {
    this.state.range[m] = range;
    this.state.judged[m] = false;
  }
  pressKey(down: boolean): void {
    const s = this.state;
    if (down && !s.keyDown) {
      s.log.presses++;
      s.judged = { amm: false, volt: false };
    }
    if (!down) s.log.keyOnRun = 0;
    s.keyDown = down;
  }
  /** A slider position that gives about this current, mA (the circuit as wired, emf now). */
  sliderFor(mA: number): number {
    let lo = 0;
    let hi = 1;
    // the current falls as the slider moves away from the end in use
    const I = (x: number) => Math.abs(this.solve({ slider: x, keyDown: true }).I) * 1000;
    const rising = I(0) > I(1);
    for (let i = 0; i < 50; i++) {
      const mid = (lo + hi) / 2;
      if (I(mid) > mA === rising) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  }

  // ---------- time ----------

  step(): void {
    const s = this.state;
    const dt = this.dt;
    const h = this.hidden;
    const sol = this.solve();
    const I = Math.abs(sol.Icell);
    if (I > 1e-6) {
      s.E = Math.max(h.E0 * P.minEShare, s.E - P.polarisation * I * dt);
      s.r += P.heating * I * I * dt;
      s.log.charge += I * dt;
    } else {
      s.E += ((h.E0 - s.E) * dt) / P.recoveryTau;
    }
    if (I <= 1e-6 || !s.keyDown) s.r += ((h.r0 - s.r) * dt) / P.coolTau;
    if (s.keyDown) {
      s.log.keyOnRun += dt;
      s.log.keyOnTotal += dt;
      s.log.longestKeyOn = Math.max(s.log.longestKeyOn, s.log.keyOnRun);
    }
    const w = (2 * Math.PI) / P.needlePeriod;
    for (const m of ['amm', 'volt'] as const) {
      const goal = this.target(m, sol);
      if (s.keyDown && !s.judged[m] && s.log.keyOnRun > 0.3) {
        if (goal > 1) s.log.overloads++;
        else if (goal < -0.02) s.log.reversed++;
        if (goal > 1 || goal < -0.02) s.judged[m] = true;
      }
      const a = w * w * (goal - s.needle[m]) - 2 * P.needleDamping * w * s.needleV[m];
      s.needleV[m] += a * dt;
      s.needle[m] += s.needleV[m] * dt;
      if (s.needle[m] > P.stopHigh) [s.needle[m], s.needleV[m]] = [P.stopHigh, 0];
      if (s.needle[m] < P.stopLow) [s.needle[m], s.needleV[m]] = [P.stopLow, 0];
    }
    s.t += dt;
  }

  advance(seconds: number): void {
    const n = Math.round(seconds / this.dt);
    for (let i = 0; i < n; i++) this.step();
  }

  /** Procedure mistakes the log shows. */
  mistakes(): MistakeTag[] {
    const log = this.state.log;
    const tags: MistakeTag[] = [];
    if (log.longestKeyOn > P.tags.keyHeldS) tags.push('key_held');
    if (log.reversed > 0) tags.push('meter_reversed');
    if (log.overloads > 0) tags.push('meter_overload');
    return tags;
  }

  snapshot(): ViSnapshot {
    return JSON.parse(JSON.stringify({ hidden: this.hidden, state: this.state })) as ViSnapshot;
  }

  restore(s: ViSnapshot): void {
    const c = JSON.parse(JSON.stringify(s)) as ViSnapshot;
    this.hidden = c.hidden;
    this.state = c.state;
  }
}
