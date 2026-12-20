/**
 * The metre bridge of sheet 33 as a circuit: the Leclanché cell (emf that falls while it
 * delivers, polarisation) through key k₂ across the wire AB; the resistance box R′ in the left
 * gap and the unknown R in the right gap, joined at O; the centre-zero galvanometer from O
 * through the protective resistor (shorted by k₁) to the jockey, which touches the wire at l cm
 * from A only while it is pressed. The wire is 100 segments of 1 cm (so wear from a dragged
 * jockey makes it non-uniform), with a small extra resistance at each end (the end corrections).
 *
 * Solved by the shared nodal solver at E = 1 V for each set-up of keys, plugs and jockey, and
 * scaled by the cell's present emf (the circuit is linear). Fixed step, deterministic from the
 * seed. Pure TypeScript.
 */
import { createRng } from './rng';
import { solveCircuit, type CircuitElement } from './circuit';
import { BRIDGE_DT, BRIDGE_PARAMS as P } from './bridgeParams';
import type { MistakeTag } from './mistakes';

export interface BridgeHidden {
  /** the unknown resistance, Ω */
  R: number;
  /** wire resistance per cm, Ω */
  rhoPerCm: number;
  /** end resistances at A and at B, Ω, and as cm of wire */
  endA: number;
  endB: number;
  endACm: number;
  endBCm: number;
  E0: number;
  r: number;
}

export interface BridgeLog {
  /** cm the jockey moved while pressed */
  dragCm: number;
  /** presses that drove the needle hard past full scale */
  slams: number;
  /** k₂ closed: this stretch and the longest so far, s */
  cellOnRun: number;
  longestCellOn: number;
  /** presses with k₁ already closed although R′ had just been changed (no coarse balance) */
  noProtection: number;
  presses: number;
}

export interface BridgeState {
  t: number;
  E: number;
  k1: boolean;
  k2: boolean;
  /** jockey position, cm from A, and whether it is pressed onto the wire */
  x: number;
  pressed: boolean;
  /** plugs pulled out of the resistance box (their coils are in) */
  plugsOut: boolean[];
  /** per 1 cm segment: resistance factor (1 = as new) */
  wear: number[];
  /** needle deflection (divisions, + to the right) and its speed */
  needle: number;
  needleV: number;
  /** R′ changed since the last press (the next press should be with k₁ open) */
  boxChanged: boolean;
  /** this press has already been judged (slam, protection) */
  pressJudged: boolean;
  log: BridgeLog;
}

/** How a bridge is built: sheet 33 by default (the box in the left gap, R in the right). */
export interface BridgeConfig {
  seed: number;
  /** the box's coils, Ω [default: sheet 33's box] */
  coils?: readonly number[];
  /** the gap the resistance box is in; the unknown is in the other [default 'left'] */
  boxGap?: 'left' | 'right';
  /** the unknown resistance at the start, Ω [default: drawn from the seed] */
  unknownR?: number;
}

export interface BridgeSnapshot {
  hidden: BridgeHidden;
  state: BridgeState;
}

const SEGMENTS = 100;

function emptyLog(): BridgeLog {
  return { dragCm: 0, slams: 0, cellOnRun: 0, longestCellOn: 0, noProtection: 0, presses: 0 };
}

export class MetreBridgeLab {
  readonly dt = BRIDGE_DT;
  hidden: BridgeHidden;
  state: BridgeState;
  /** galvanometer and cell currents at E = 1 V for the present set-up */
  private cache: { key: string; ig: number; icell: number } | null = null;
  /** bumped whenever the wire wears, so the cache sees it without comparing 100 numbers */
  private wearVersion = 0;
  readonly coils: readonly number[];
  readonly boxGap: 'left' | 'right';

  constructor(cfg: BridgeConfig) {
    this.coils = cfg.coils ?? P.boxCoils;
    this.boxGap = cfg.boxGap ?? 'left';
    const r = createRng(cfg.seed).fork('bridge');
    const rhoPerCm = r.uniform(P.wireOhms[0], P.wireOhms[1]) / SEGMENTS;
    const endACm = r.uniform(P.endCm[0], P.endCm[1]);
    const endBCm = r.uniform(P.endCm[0], P.endCm[1]);
    const E0 = r.uniform(P.cellE[0], P.cellE[1]);
    this.hidden = {
      R: cfg.unknownR ?? Math.round(r.uniform(P.unknownR[0], P.unknownR[1]) * 100) / 100,
      rhoPerCm,
      endA: endACm * rhoPerCm,
      endB: endBCm * rhoPerCm,
      endACm,
      endBCm,
      E0,
      r: r.uniform(P.cellR[0], P.cellR[1]),
    };
    this.state = {
      t: 0,
      E: E0,
      k1: false,
      k2: false,
      x: 50,
      pressed: false,
      plugsOut: this.coils.map(() => false),
      wear: Array.from({ length: SEGMENTS }, () => 1),
      needle: 0,
      needleV: 0,
      boxChanged: true,
      pressJudged: false,
      log: emptyLog(),
    };
  }

  /** R′: the coils whose plugs are out, Ω */
  boxR(plugsOut = this.state.plugsOut): number {
    let s = 0;
    plugsOut.forEach((out, i) => {
      if (out) s += this.coils[i]!;
    });
    return Math.round(s * 1000) / 1000;
  }

  /** The circuit as it is now (jockey on the wire only when pressed), at emf `E`. */
  netlist(o: { x?: number; pressed?: boolean; k1?: boolean; E?: number } = {}): CircuitElement[] {
    const s = this.state;
    const h = this.hidden;
    const x = Math.min(SEGMENTS, Math.max(0, o.x ?? s.x));
    const pressed = o.pressed ?? s.pressed;
    const k1 = o.k1 ?? s.k1;
    const els: CircuitElement[] = [
      { kind: 'cell', id: 'cell', a: 'A', b: 'N', E: o.E ?? 1, r: h.r },
      ...this.gaps(),
      { kind: 'resistor', id: 'endA', a: 'A', b: 'w0', R: h.endA },
      { kind: 'resistor', id: 'endB', a: `w${SEGMENTS}`, b: 'B', R: h.endB },
    ];
    if (s.k2) els.push({ kind: 'resistor', id: 'k2', a: 'N', b: 'B', R: P.keyOhms });
    const k = Math.min(SEGMENTS - 1, Math.floor(x));
    // The jockey splits segment k. A piece under 1 µΩ would make the matrix stiff, so then the
    // jockey sits on the nearer node instead (a shift of at most 5e-5 cm).
    let jNode = 'J';
    const Rk = h.rhoPerCm * s.wear[k]!;
    const f = x - k;
    if (pressed && Rk * f < 1e-6) jNode = `w${k}`;
    else if (pressed && Rk * (1 - f) < 1e-6) jNode = `w${k + 1}`;
    for (let i = 0; i < SEGMENTS; i++) {
      const R = h.rhoPerCm * s.wear[i]!;
      if (pressed && i === k && jNode === 'J') {
        els.push({ kind: 'resistor', id: `s${i}a`, a: `w${i}`, b: 'J', R: R * f });
        els.push({ kind: 'resistor', id: `s${i}b`, a: 'J', b: `w${i + 1}`, R: R * (1 - f) });
      } else els.push({ kind: 'resistor', id: `s${i}`, a: `w${i}`, b: `w${i + 1}`, R });
    }
    if (pressed) {
      els.push({ kind: 'resistor', id: 'galvo', a: 'O', b: 'G', R: P.galvoOhms });
      els.push({ kind: 'resistor', id: 'protect', a: 'G', b: jNode, R: P.protectOhms });
      if (k1) els.push({ kind: 'switch', id: 'k1', a: 'G', b: jNode, closed: true });
    }
    return els;
  }

  /** The two gaps: the box and the unknown, each with its copper strip. */
  private gaps(): CircuitElement[] {
    const box = Math.max(1e-4, this.boxR()) + P.stripOhms;
    const R = this.hidden.R + P.stripOhms;
    const [left, right] = this.boxGap === 'left' ? [box, R] : [R, box];
    return [
      { kind: 'resistor', id: this.boxGap === 'left' ? 'box' : 'R', a: 'A', b: 'O', R: left },
      { kind: 'resistor', id: this.boxGap === 'left' ? 'R' : 'box', a: 'O', b: 'B', R: right },
    ];
  }

  /**
   * The same circuit with the wire lumped into its two pieces either side of the jockey (no other
   * branch joins the wire between its ends, so this is exact): 6 nodes instead of 105.
   */
  lumpedNetlist(o: { x?: number; pressed?: boolean; k1?: boolean } = {}): CircuitElement[] {
    const s = this.state;
    const h = this.hidden;
    const x = Math.min(SEGMENTS, Math.max(0, o.x ?? s.x));
    const pressed = o.pressed ?? s.pressed;
    const k1 = o.k1 ?? s.k1;
    const k = Math.min(SEGMENTS - 1, Math.floor(x));
    let before = 0;
    for (let i = 0; i < k; i++) before += s.wear[i]!;
    let after = 0;
    for (let i = k + 1; i < SEGMENTS; i++) after += s.wear[i]!;
    const f = x - k;
    const Rk = h.rhoPerCm * s.wear[k]!;
    const ra = h.endA + h.rhoPerCm * before + Rk * f;
    const rb = Rk * (1 - f) + h.rhoPerCm * after + h.endB;
    const els: CircuitElement[] = [
      { kind: 'cell', id: 'cell', a: 'A', b: 'N', E: 1, r: h.r },
      ...this.gaps(),
    ];
    if (s.k2) els.push({ kind: 'resistor', id: 'k2', a: 'N', b: 'B', R: P.keyOhms });
    if (pressed) {
      els.push({ kind: 'resistor', id: 'wa', a: 'A', b: 'J', R: Math.max(1e-6, ra) });
      els.push({ kind: 'resistor', id: 'wb', a: 'J', b: 'B', R: Math.max(1e-6, rb) });
      els.push({ kind: 'resistor', id: 'galvo', a: 'O', b: 'G', R: P.galvoOhms });
      els.push({ kind: 'resistor', id: 'protect', a: 'G', b: 'J', R: P.protectOhms });
      if (k1) els.push({ kind: 'switch', id: 'k1', a: 'G', b: 'J', closed: true });
    } else els.push({ kind: 'resistor', id: 'wire', a: 'A', b: 'B', R: ra + rb });
    return els;
  }

  /** Change the unknown resistance (a heated coil), Ω. */
  setUnknown(R: number): void {
    if (R === this.hidden.R) return;
    this.hidden.R = R;
  }

  /** Galvanometer current (O → jockey) and cell current, A, at E = 1 V (cached). */
  private unitCurrents(): { ig: number; icell: number } {
    const s = this.state;
    const key = `${s.x.toFixed(4)}|${s.pressed}|${s.k1}|${s.k2}|${s.plugsOut.join()}|${this.wearVersion}|${this.hidden.R}`;
    if (this.cache?.key === key) return this.cache;
    const sol = solveCircuit(this.lumpedNetlist(), 'B');
    const ig = s.pressed ? sol.current.get('galvo')! : 0;
    const icell = -sol.current.get('cell')!;
    this.cache = { key, ig, icell };
    return this.cache;
  }

  /** Galvanometer current now, A (+ from O to the jockey). */
  galvoCurrent(): number {
    return this.state.k2 ? this.unitCurrents().ig * this.state.E : 0;
  }

  /** Where the needle is heading, divisions (unclamped). */
  targetDeflection(): number {
    return this.galvoCurrent() * P.divPerAmp;
  }

  /**
   * The true balance point, cm from A: where the galvanometer current is zero with k₁ closed,
   * found by bisection on the circuit (so wear counts). Null if it is off the wire.
   */
  balancePoint(): number | null {
    const g = (x: number) => {
      const sol = solveCircuit(this.lumpedNetlist({ x, pressed: true, k1: true }), 'B');
      return sol.current.get('galvo')!;
    };
    let lo = 0.01;
    let hi = SEGMENTS - 0.01;
    let glo = g(lo);
    if (glo * g(hi) > 0) return null;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      const gm = g(mid);
      if (gm * glo > 0) {
        lo = mid;
        glo = gm;
      } else hi = mid;
    }
    return (lo + hi) / 2;
  }

  /** The balance point of a uniform wire with these end resistances (the sheet's formula with
   * end corrections): R′/R = (λ_A + ρl)/(λ_B + ρ(100 − l)). */
  formulaBalance(boxR = this.boxR()): number {
    const h = this.hidden;
    const box = boxR + P.stripOhms;
    const R = h.R + P.stripOhms;
    // left/right = (λ_A + ρl)/(λ_B + ρ(100 − l))
    const [Rl, Rr] = this.boxGap === 'left' ? [box, R] : [R, box];
    return (Rl * h.endB + 100 * h.rhoPerCm * Rl - Rr * h.endA) / (h.rhoPerCm * (Rl + Rr));
  }

  setPlug(i: number, out: boolean): void {
    if (this.state.plugsOut[i] === out) return;
    this.state.plugsOut[i] = out;
    this.state.boxChanged = true;
  }

  /** Pull out exactly the plugs that make R′ (greedy from the largest coil); false if not possible. */
  setBoxTo(ohms: number): boolean {
    const out = this.coils.map(() => false);
    let left = Math.round(ohms * 1000);
    for (let i = this.coils.length - 1; i >= 0; i--) {
      const c = Math.round(this.coils[i]! * 1000);
      if (c <= left) {
        out[i] = true;
        left -= c;
      }
    }
    if (left !== 0) return false;
    out.forEach((o, i) => this.setPlug(i, o));
    return true;
  }

  setK1(closed: boolean): void {
    this.state.k1 = closed;
    this.state.pressJudged = false;
  }

  setK2(closed: boolean): void {
    if (!closed) this.state.log.cellOnRun = 0;
    this.state.k2 = closed;
  }

  /** Move the jockey; moving it while pressed drags it along the wire (and wears it). */
  moveJockey(x: number): void {
    const s = this.state;
    const to = Math.min(SEGMENTS, Math.max(0, x));
    if (s.pressed && to !== s.x) {
      const a = Math.min(s.x, to);
      const b = Math.max(s.x, to);
      s.log.dragCm += b - a;
      for (let i = Math.floor(a); i < Math.min(SEGMENTS, Math.ceil(b)); i++) {
        const covered = Math.min(b, i + 1) - Math.max(a, i);
        s.wear[i] = s.wear[i]! * (1 + P.wearPerDrag * covered);
      }
      this.wearVersion++;
    }
    s.x = to;
  }

  press(on: boolean): void {
    const s = this.state;
    if (on && !s.pressed) {
      s.log.presses++;
      s.pressJudged = false;
      if (s.boxChanged && s.k1) s.log.noProtection++;
      s.boxChanged = false;
    }
    s.pressed = on;
  }

  step(): void {
    const s = this.state;
    const dt = this.dt;
    const h = this.hidden;
    // the cell: polarises while it delivers, recovers while the key is open
    const icell = s.k2 ? this.unitCurrents().icell * s.E : 0;
    s.E += (-P.polarisation * Math.abs(icell) + (h.E0 - s.E) / P.recoveryTau) * dt;
    s.E = Math.max(P.minEShare * h.E0, Math.min(h.E0, s.E));
    if (s.k2) {
      s.log.cellOnRun += dt;
      s.log.longestCellOn = Math.max(s.log.longestCellOn, s.log.cellOnRun);
    }
    // the needle: a damped oscillator towards the deflection the current asks for
    const target = this.targetDeflection();
    if (s.pressed && !s.pressJudged && s.k2) {
      s.pressJudged = true;
      if (Math.abs(target) > P.slamFactor * P.fullScale) s.log.slams++;
    }
    const lim = P.fullScale * 1.1; // the stop pins
    const w = (2 * Math.PI) / P.needlePeriod;
    const a =
      w * w * (Math.max(-lim, Math.min(lim, target)) - s.needle) -
      2 * P.needleDamping * w * s.needleV;
    s.needleV += a * dt;
    s.needle += s.needleV * dt;
    if (Math.abs(s.needle) > lim) {
      s.needle = Math.sign(s.needle) * lim;
      s.needleV = 0;
    }
    s.t += dt;
  }

  advance(seconds: number): void {
    const n = Math.round(seconds / this.dt);
    for (let i = 0; i < n; i++) this.step();
  }

  mistakes(): MistakeTag[] {
    const log = this.state.log;
    const tags: MistakeTag[] = [];
    if (log.dragCm > P.tags.dragCm) tags.push('jockey_dragged');
    if (log.slams > 0) tags.push('galvo_slam');
    if (log.longestCellOn > P.tags.cellOnS) tags.push('cell_left_on');
    if (log.noProtection > 0) tags.push('no_protection');
    return tags;
  }

  snapshot(): BridgeSnapshot {
    return structuredClone({ hidden: this.hidden, state: this.state });
  }

  restore(s: BridgeSnapshot): void {
    this.hidden = structuredClone(s.hidden);
    this.state = structuredClone(s.state);
    this.cache = null;
    this.wearVersion++;
  }
}
