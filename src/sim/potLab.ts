/**
 * The potentiometer of sheets 35 and 37 as a circuit. The driver (a 2 V accumulator, or two in
 * series for sheet 35's graph method, with an optional resistance R₀ in series) drives a steady
 * current through the 4 m wire AB through its key. The cells under test hang from end A: their
 * other side goes through the centre-zero galvanometer and the protective resistor (shorted by
 * its key) to the jockey, which touches the wire at x cm from A only while it is pressed.
 *
 * Sheet 35 ("compare"): the Leclanché cell E₁ and the Daniell cell E₂, either both with + at A
 * (circuit a) or in series opposing (circuit b), and the two-way key Q choosing C or D.
 * Sheet 37 ("internal"): the Leclanché cell with + at A and the box R across it through k₁.
 *
 * The wire is 400 segments of 1 cm (so wear from a dragged jockey makes it non-uniform), with a
 * small extra resistance at each end. Solved by the shared nodal solver with the wire lumped
 * either side of the jockey. Cells polarise and warm while they deliver current. Fixed step,
 * deterministic from the seed. Pure TypeScript.
 */
import { createRng } from './rng';
import { solveCircuit, type CircuitElement } from './circuit';
import { POT_DT, POT_PARAMS as P } from './potParams';
import type { MistakeTag } from './mistakes';

export type CellId = 'L' | 'D';

/** What hangs from end A (data only, so a snapshot holds it). */
export type PotBranch =
  | {
      kind: 'compare';
      circuit: 'a' | 'b';
      q: 'C' | 'D';
      /** a cell joined the wrong way round */
      reversed: Record<CellId, boolean>;
    }
  | {
      kind: 'internal';
      /** k₁: the box R across the cell */
      load: boolean;
      plugsOut: boolean[];
      reversed: boolean;
    };

export interface PotHidden {
  /** wire resistance per cm, Ω */
  rhoPerCm: number;
  /** end resistances at A and at B, Ω, and as cm of wire */
  endA: number;
  endB: number;
  endACm: number;
  endBCm: number;
  accE0: number;
  accR: number;
  /** each cell's emf and internal resistance at the start */
  cells: Record<CellId, { E0: number; r0: number }>;
}

export interface PotLog {
  /** cm the jockey moved while pressed */
  dragCm: number;
  /** unprotected presses that drove the needle hard past full scale */
  slams: number;
  /** presses unprotected straight after the circuit changed (no coarse balance first) */
  noProtection: number;
  presses: number;
  /** sheet 37: the box across the cell, this stretch and the longest so far, s */
  loadRun: number;
  longestLoad: number;
}

export interface PotState {
  t: number;
  /** the accumulator's emf now (the larger driver is two of them) */
  accE: number;
  driverKey: boolean;
  /** sheet 35's graph method: the larger driver, and R₀ in series with it, Ω */
  bigDriver: boolean;
  seriesR: number;
  /** the protective resistor shorted (its key closed) */
  shortProtect: boolean;
  /** jockey position, cm from A, and whether it is pressed onto the wire */
  x: number;
  pressed: boolean;
  /** per 1 cm segment: resistance factor (1 = as new) */
  wear: number[];
  needle: number;
  needleV: number;
  cells: Record<CellId, { E: number; r: number }>;
  branch: PotBranch;
  /** the circuit changed since the last press (the next press should be protected) */
  changed: boolean;
  pressJudged: boolean;
  log: PotLog;
}

export interface PotConfig {
  seed: number;
  kind: 'compare' | 'internal';
  /** sheet 37's box coils, Ω [default POT_PARAMS.boxCoils] */
  coils?: readonly number[];
}

export interface PotSnapshot {
  hidden: PotHidden;
  state: PotState;
}

const SEG = P.wireCm;

function emptyLog(): PotLog {
  return { dragCm: 0, slams: 0, noProtection: 0, presses: 0, loadRun: 0, longestLoad: 0 };
}

interface Solved {
  /** galvanometer current from the cells' side T to the jockey, A */
  ig: number;
  /** current the accumulator delivers, A */
  iacc: number;
  /** current each cell delivers, A */
  icell: Record<CellId, number>;
}

export class PotentiometerLab {
  readonly dt = POT_DT;
  readonly coils: readonly number[];
  hidden: PotHidden;
  state: PotState;
  private cache: { key: string; sol: Solved } | null = null;
  private wearVersion = 0;

  constructor(cfg: PotConfig) {
    this.coils = cfg.coils ?? P.boxCoils;
    const r = createRng(cfg.seed).fork('pot');
    const rhoPerCm = r.uniform(P.wireOhms[0], P.wireOhms[1]) / SEG;
    const endACm = r.uniform(P.endCm[0], P.endCm[1]);
    const endBCm = r.uniform(P.endCm[0], P.endCm[1]);
    const accE0 = r.uniform(P.accE[0], P.accE[1]);
    const accR = r.uniform(P.accR[0], P.accR[1]);
    const L = { E0: r.uniform(P.leclE[0], P.leclE[1]), r0: r.uniform(P.leclR[0], P.leclR[1]) };
    const D = { E0: r.uniform(P.danE[0], P.danE[1]), r0: r.uniform(P.danR[0], P.danR[1]) };
    this.hidden = {
      rhoPerCm,
      endA: endACm * rhoPerCm,
      endB: endBCm * rhoPerCm,
      endACm,
      endBCm,
      accE0,
      accR,
      cells: { L, D },
    };
    this.state = {
      t: 0,
      accE: accE0,
      driverKey: false,
      bigDriver: false,
      seriesR: 0,
      shortProtect: false,
      x: 50,
      pressed: false,
      wear: Array.from({ length: SEG }, () => 1),
      needle: 0,
      needleV: 0,
      cells: { L: { E: L.E0, r: L.r0 }, D: { E: D.E0, r: D.r0 } },
      branch:
        cfg.kind === 'compare'
          ? { kind: 'compare', circuit: 'a', q: 'C', reversed: { L: false, D: false } }
          : {
              kind: 'internal',
              load: false,
              plugsOut: this.coils.map(() => false),
              reversed: false,
            },
      changed: true,
      pressJudged: false,
      log: emptyLog(),
    };
  }

  get wireCm(): number {
    return SEG;
  }

  /** The driver's emf and internal resistance now. */
  driver(): { E: number; r: number } {
    const n = this.state.bigDriver ? P.bigE : 1;
    return { E: n * this.state.accE, r: n * this.hidden.accR };
  }

  /** Sheet 37's box R: the coils whose plugs are out, Ω. */
  boxR(plugsOut?: readonly boolean[]): number {
    const b = this.state.branch;
    const out = plugsOut ?? (b.kind === 'internal' ? b.plugsOut : []);
    let s = 0;
    out.forEach((o, i) => {
      if (o) s += this.coils[i]!;
    });
    return Math.round(s * 1000) / 1000;
  }

  private branchElements(loadOverride?: boolean): CircuitElement[] {
    const b0 = this.state.branch;
    const b =
      b0.kind === 'internal' && loadOverride !== undefined ? { ...b0, load: loadOverride } : b0;
    const c = this.state.cells;
    const cell = (id: CellId, plus: string, minus: string, rev: boolean): CircuitElement => ({
      kind: 'cell',
      id,
      a: rev ? minus : plus,
      b: rev ? plus : minus,
      E: c[id].E,
      r: c[id].r,
    });
    if (b.kind === 'compare') {
      const els: CircuitElement[] =
        b.circuit === 'a'
          ? [cell('L', 'A', 'C', b.reversed.L), cell('D', 'A', 'Dn', b.reversed.D)]
          : [cell('L', 'A', 'C', b.reversed.L), cell('D', 'Dn', 'C', b.reversed.D)];
      els.push({ kind: 'switch', id: 'q', a: 'T', b: b.q === 'C' ? 'C' : 'Dn', closed: true });
      return els;
    }
    const els: CircuitElement[] = [cell('L', 'A', 'T', b.reversed)];
    if (b.load) {
      els.push({ kind: 'resistor', id: 'box', a: 'A', b: 'K', R: Math.max(1e-3, this.boxR()) });
      els.push({ kind: 'resistor', id: 'k1', a: 'K', b: 'T', R: P.keyOhms });
    }
    return els;
  }

  /**
   * The circuit with the wire lumped into its two pieces either side of the jockey (nothing else
   * joins the wire between its ends, so this is exact).
   */
  netlist(
    o: {
      x?: number;
      pressed?: boolean;
      shortProtect?: boolean;
      load?: boolean;
      driverKey?: boolean;
    } = {},
  ): CircuitElement[] {
    const s = this.state;
    const h = this.hidden;
    const x = Math.min(SEG, Math.max(0, o.x ?? s.x));
    const pressed = o.pressed ?? s.pressed;
    const shorted = o.shortProtect ?? s.shortProtect;
    const k = Math.min(SEG - 1, Math.floor(x));
    let before = 0;
    for (let i = 0; i < k; i++) before += s.wear[i]!;
    let after = 0;
    for (let i = k + 1; i < SEG; i++) after += s.wear[i]!;
    const f = x - k;
    const Rk = h.rhoPerCm * s.wear[k]!;
    const ra = h.endA + h.rhoPerCm * before + Rk * f;
    const rb = Rk * (1 - f) + h.rhoPerCm * after + h.endB;
    const d = this.driver();
    const els: CircuitElement[] = [{ kind: 'cell', id: 'acc', a: 'P', b: 'B', E: d.E, r: d.r }];
    if (o.driverKey ?? s.driverKey) {
      if (s.seriesR > 0) {
        els.push({ kind: 'resistor', id: 'key', a: 'P', b: 'R0', R: P.keyOhms });
        els.push({ kind: 'resistor', id: 'R0', a: 'R0', b: 'A', R: s.seriesR });
      } else els.push({ kind: 'resistor', id: 'key', a: 'P', b: 'A', R: P.keyOhms });
    }
    els.push(...this.branchElements(o.load));
    if (pressed) {
      els.push({ kind: 'resistor', id: 'wa', a: 'A', b: 'J', R: Math.max(1e-6, ra) });
      els.push({ kind: 'resistor', id: 'wb', a: 'J', b: 'B', R: Math.max(1e-6, rb) });
      els.push({ kind: 'resistor', id: 'galvo', a: 'T', b: 'G', R: P.galvoOhms });
      els.push({ kind: 'resistor', id: 'protect', a: 'G', b: 'J', R: P.protectOhms });
      if (shorted) els.push({ kind: 'switch', id: 'k2', a: 'G', b: 'J', closed: true });
    } else els.push({ kind: 'resistor', id: 'wire', a: 'A', b: 'B', R: ra + rb });
    return els;
  }

  private solve(
    o: {
      x?: number;
      pressed?: boolean;
      shortProtect?: boolean;
      load?: boolean;
      driverKey?: boolean;
    } = {},
  ): Solved {
    const sol = solveCircuit(this.netlist(o), 'B');
    const pressed = o.pressed ?? this.state.pressed;
    const icell = (id: CellId) => {
      const i = sol.current.get(id);
      return i === undefined ? 0 : -i;
    };
    return {
      ig: pressed ? sol.current.get('galvo')! : 0,
      iacc: -sol.current.get('acc')!,
      icell: { L: icell('L'), D: icell('D') },
    };
  }

  /**
   * The jockey lifted: the driver loop and the cells are separate circuits, solved by hand
   * (exact; a test checks it against the solver).
   */
  idleSolution(): Solved {
    const s = this.state;
    const h = this.hidden;
    const d = this.driver();
    const loop = d.r + P.keyOhms + s.seriesR + h.endA + h.endB + h.rhoPerCm * this.wireSum();
    const iacc = s.driverKey ? d.E / loop : 0;
    const b = s.branch;
    let iL = 0;
    if (b.kind === 'internal' && b.load)
      iL = s.cells.L.E / (Math.max(1e-3, this.boxR()) + P.keyOhms + s.cells.L.r);
    return { ig: 0, iacc, icell: { L: iL, D: 0 } };
  }

  /** the wire's resistance in units of ρ (cm of new wire), cached with the wear */
  private wireSumCache = { version: -1, sum: 0 };
  private wireSum(): number {
    if (this.wireSumCache.version !== this.wearVersion) {
      let sum = 0;
      for (const w of this.state.wear) sum += w;
      this.wireSumCache = { version: this.wearVersion, sum };
    }
    return this.wireSumCache.sum;
  }

  /** The present circuit solved (cached while nothing changes). */
  private solved(): Solved {
    const s = this.state;
    if (!s.pressed) return this.idleSolution();
    const key = [
      s.x.toFixed(4),
      s.pressed,
      s.shortProtect,
      s.driverKey,
      s.bigDriver,
      s.seriesR,
      s.accE.toFixed(9),
      s.cells.L.E.toFixed(9),
      s.cells.L.r.toFixed(9),
      s.cells.D.E.toFixed(9),
      s.cells.D.r.toFixed(9),
      JSON.stringify(s.branch),
      this.wearVersion,
    ].join('|');
    if (this.cache?.key === key) return this.cache.sol;
    const sol = this.solve();
    this.cache = { key, sol };
    return sol;
  }

  /** Galvanometer current now, A. */
  galvoCurrent(): number {
    return this.solved().ig;
  }

  /** Current through the wire from the driver now, A (a milliammeter in series would show it). */
  driverCurrent(): number {
    return this.solved().iacc;
  }

  /** Where the needle is heading, divisions (unclamped). */
  targetDeflection(): number {
    return this.galvoCurrent() * P.divPerAmp;
  }

  /** Potential gradient along the wire now, V/cm (current × resistance per cm). */
  gradient(): number {
    const s = this.state;
    if (!s.driverKey) return 0;
    const sol = solveCircuit(this.netlist({ pressed: false }), 'B');
    return -sol.current.get('acc')! * this.hidden.rhoPerCm;
  }

  /**
   * The true balance point, cm from A: where the galvanometer current is zero with the
   * protective resistor shorted and the driver key closed (the balance belongs to the circuit,
   * not to whether k₁ is closed at this moment), by bisection on the circuit (wear counts).
   * Null if it is off the wire.
   */
  balancePoint(o: { load?: boolean } = {}): number | null {
    const g = (x: number) =>
      this.solve({ x, pressed: true, shortProtect: true, load: o.load, driverKey: true }).ig;
    let lo = 0.01;
    let hi = SEG - 0.01;
    let glo = g(lo);
    if (glo * g(hi) > 0) return null;
    for (let i = 0; i < 44; i++) {
      const mid = (lo + hi) / 2;
      const gm = g(mid);
      if (gm * glo > 0) {
        lo = mid;
        glo = gm;
      } else hi = mid;
    }
    return (lo + hi) / 2;
  }

  /** The emf the jockey balances now, V (what V_A − V_J must be): the branch's open-circuit pd. */
  branchEmf(): number {
    const b = this.state.branch;
    const c = this.state.cells;
    if (b.kind === 'compare') {
      const L = (b.reversed.L ? -1 : 1) * c.L.E;
      const D = (b.reversed.D ? -1 : 1) * c.D.E;
      if (b.q === 'C') return L;
      return b.circuit === 'a' ? D : L - D;
    }
    const E = (b.reversed ? -1 : 1) * c.L.E;
    if (!b.load) return E;
    const R = Math.max(1e-3, this.boxR()) + P.keyOhms;
    return (E * R) / (R + c.L.r);
  }

  private setBranch(p: Partial<PotBranch>): void {
    const before = JSON.stringify(this.state.branch);
    this.state.branch = { ...this.state.branch, ...p } as PotBranch;
    if (JSON.stringify(this.state.branch) !== before) this.state.changed = true;
  }

  /** Sheet 35: the two-way key Q to C or D. */
  setQ(q: 'C' | 'D'): void {
    if (this.state.branch.kind === 'compare') this.setBranch({ q });
  }

  /** Sheet 35: circuit (a) or (b). */
  setCircuit(circuit: 'a' | 'b'): void {
    if (this.state.branch.kind === 'compare') this.setBranch({ circuit });
  }

  /** A cell joined the wrong way round (or put right). */
  setReversed(id: CellId, rev: boolean): void {
    const b = this.state.branch;
    if (b.kind === 'compare') this.setBranch({ reversed: { ...b.reversed, [id]: rev } });
    else if (id === 'L') this.setBranch({ reversed: rev });
  }

  /** Sheet 37: k₁, the box across the cell. */
  setLoad(on: boolean): void {
    const b = this.state.branch;
    if (b.kind !== 'internal') return;
    if (!on) this.state.log.loadRun = 0;
    this.setBranch({ load: on });
  }

  setPlug(i: number, out: boolean): void {
    const b = this.state.branch;
    if (b.kind !== 'internal' || b.plugsOut[i] === out) return;
    const plugsOut = b.plugsOut.slice();
    plugsOut[i] = out;
    this.setBranch({ plugsOut });
  }

  /** Pull out exactly the plugs that make R (greedy from the largest coil); false if not possible. */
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

  setDriverKey(closed: boolean): void {
    if (this.state.driverKey !== closed) this.state.changed = true;
    this.state.driverKey = closed;
  }

  /** Sheet 35's graph method: the larger driver and R₀ in series. */
  setDriver(big: boolean, seriesR: number): void {
    const s = this.state;
    if (s.bigDriver !== big || s.seriesR !== seriesR) s.changed = true;
    s.bigDriver = big;
    s.seriesR = Math.max(0, seriesR);
  }

  /** The protective resistor's key: closed shorts it (the galvanometer at full sensitivity). */
  setShortProtect(closed: boolean): void {
    this.state.shortProtect = closed;
    this.state.pressJudged = false;
  }

  /** Move the jockey; moving it while pressed drags it along the wire (and wears it). */
  moveJockey(x: number): void {
    const s = this.state;
    const to = Math.min(SEG, Math.max(0, x));
    if (s.pressed && to !== s.x) {
      const a = Math.min(s.x, to);
      const b = Math.max(s.x, to);
      s.log.dragCm += b - a;
      for (let i = Math.floor(a); i < Math.min(SEG, Math.ceil(b)); i++) {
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
      if (s.changed && s.shortProtect) s.log.noProtection++;
      s.changed = false;
    }
    s.pressed = on;
  }

  step(): void {
    const s = this.state;
    const h = this.hidden;
    const dt = this.dt;
    const sol = this.solved();
    // the accumulator runs down a little while it delivers, and recovers slowly
    const n = s.bigDriver ? P.bigE : 1;
    s.accE +=
      (-P.accDrainPerC * Math.abs(sol.iacc) * n + (h.accE0 - s.accE) / P.accRecoveryTau) * dt;
    // the cells polarise and warm while they deliver, and recover while they rest
    for (const id of ['L', 'D'] as const) {
      const c = s.cells[id];
      const i = sol.icell[id];
      const base = h.cells[id];
      c.E += (-P.polarisation * Math.abs(i) + (base.E0 - c.E) / P.recoveryTau) * dt;
      c.E = Math.max(P.minEShare * base.E0, Math.min(base.E0, c.E));
      c.r += (P.heating * i * i - (c.r - base.r0) / P.coolTau) * dt;
      c.r = Math.max(base.r0, c.r);
    }
    const b = s.branch;
    if (b.kind === 'internal' && b.load) {
      s.log.loadRun += dt;
      s.log.longestLoad = Math.max(s.log.longestLoad, s.log.loadRun);
    }
    // the needle: a damped oscillator towards the deflection the current asks for
    const target = this.targetDeflection();
    if (s.pressed && !s.pressJudged) {
      s.pressJudged = true;
      if (s.shortProtect && Math.abs(target) > P.slamFactor * P.fullScale) s.log.slams++;
    }
    const lim = P.fullScale * 1.1;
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
    if (log.noProtection > 0) tags.push('no_protection');
    if (log.longestLoad > P.tags.loadOnS) tags.push('cell_left_on');
    return tags;
  }

  snapshot(): PotSnapshot {
    return structuredClone({ hidden: this.hidden, state: this.state });
  }

  restore(s: PotSnapshot): void {
    this.hidden = structuredClone(s.hidden);
    this.state = structuredClone(s.state);
    this.cache = null;
    this.wearVersion++;
  }
}
