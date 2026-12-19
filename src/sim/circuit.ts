/**
 * A small DC circuit solver for the electricity sheets (32, 33, 34, 35, 37): nodal analysis
 * with cells as Norton sources (E with internal resistance r), resistors and keys. It is solved
 * again whenever the circuit changes. Pure TypeScript, deterministic.
 *
 * Every node also has a tiny conductance to ground (GMIN), so a part that is not connected to
 * anything still solves (its voltages float to 0) instead of making the matrix singular.
 */

export type CircuitElement =
  | { kind: 'resistor'; id: string; a: string; b: string; R: number }
  /** a cell: `a` is its + terminal; E drives current out of `a` through the outside circuit */
  | { kind: 'cell'; id: string; a: string; b: string; E: number; r: number }
  /** a key or switch: closed = a very small resistance, open = nothing */
  | { kind: 'switch'; id: string; a: string; b: string; closed: boolean };

export interface CircuitSolution {
  /** node voltages, V (ground = 0) */
  v: ReadonlyMap<string, number>;
  /** current through each element from `a` to `b`, A (for a cell: negative when it delivers) */
  current: ReadonlyMap<string, number>;
  /** power dissipated in resistors and switches, W, and delivered by the cells, W */
  power: { dissipated: number; delivered: number };
}

/** resistance of a closed key, Ω [estimated: a clean plug key] */
export const R_CLOSED = 1e-4;
/** leak conductance from every node to ground, S (keeps floating parts solvable) */
const GMIN = 1e-12;

/** Solve A·x = b in place (Gaussian elimination with partial pivoting). */
export function solveLinear(A: Float64Array[], b: Float64Array): Float64Array {
  const n = b.length;
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r]![c]!) > Math.abs(A[p]![c]!)) p = r;
    if (Math.abs(A[p]![c]!) < 1e-300) throw new Error('singular circuit matrix');
    if (p !== c) {
      [A[p], A[c]] = [A[c]!, A[p]!];
      [b[p], b[c]] = [b[c]!, b[p]!];
    }
    const row = A[c]!;
    for (let r = c + 1; r < n; r++) {
      const f = A[r]![c]! / row[c]!;
      if (f === 0) continue;
      const rr = A[r]!;
      for (let k = c; k < n; k++) rr[k]! -= f * row[k]!;
      b[r]! -= f * b[c]!;
    }
  }
  const x = new Float64Array(n);
  for (let r = n - 1; r >= 0; r--) {
    let s = b[r]!;
    const row = A[r]!;
    for (let k = r + 1; k < n; k++) s -= row[k]! * x[k]!;
    x[r] = s / row[r]!;
  }
  return x;
}

function conductance(e: CircuitElement): number {
  if (e.kind === 'resistor') return 1 / e.R;
  if (e.kind === 'cell') return 1 / e.r;
  return e.closed ? 1 / R_CLOSED : 0;
}

/** Node voltages and element currents of the circuit, `ground` at 0 V. */
export function solveCircuit(elements: readonly CircuitElement[], ground: string): CircuitSolution {
  const names: string[] = [];
  const index = new Map<string, number>();
  const node = (n: string) => {
    if (n === ground) return -1;
    let i = index.get(n);
    if (i === undefined) {
      i = names.length;
      names.push(n);
      index.set(n, i);
    }
    return i;
  };
  for (const e of elements) {
    if (e.kind === 'resistor' && !(e.R > 0)) throw new Error(`resistor ${e.id}: R must be > 0`);
    if (e.kind === 'cell' && !(e.r > 0)) throw new Error(`cell ${e.id}: r must be > 0`);
    node(e.a);
    node(e.b);
  }
  const n = names.length;
  const A = Array.from({ length: n }, () => new Float64Array(n));
  const rhs = new Float64Array(n);
  for (let i = 0; i < n; i++) A[i]![i] = GMIN;
  for (const e of elements) {
    const g = conductance(e);
    if (g === 0) continue;
    const a = node(e.a);
    const b = node(e.b);
    if (a >= 0) A[a]![a]! += g;
    if (b >= 0) A[b]![b]! += g;
    if (a >= 0 && b >= 0) {
      A[a]![b]! -= g;
      A[b]![a]! -= g;
    }
    if (e.kind === 'cell') {
      // Norton: a current E/r pushed into the + node, out of the − node
      const j = e.E / e.r;
      if (a >= 0) rhs[a]! += j;
      if (b >= 0) rhs[b]! -= j;
    }
  }
  const x = n > 0 ? solveLinear(A, rhs) : new Float64Array(0);
  const v = new Map<string, number>([[ground, 0]]);
  names.forEach((name, i) => v.set(name, x[i]!));
  const current = new Map<string, number>();
  let dissipated = 0;
  let delivered = 0;
  for (const e of elements) {
    const dv = v.get(e.a)! - v.get(e.b)!;
    if (e.kind === 'cell') {
      const i = (dv - e.E) / e.r;
      current.set(e.id, i);
      delivered += -i * e.E;
      dissipated += i * i * e.r;
    } else {
      const g = conductance(e);
      const i = dv * g;
      current.set(e.id, i);
      dissipated += dv * i;
    }
  }
  // the GMIN leaks to ground are resistors too
  for (const xi of x) dissipated += GMIN * xi * xi;
  return { v, current, power: { dissipated, delivered } };
}
