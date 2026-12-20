/**
 * Checks of the student's work: one column of the table (1/u and 1/v with the sheets' signs)
 * worked by hand, the line on the graph of 1/v against 1/u, and the calculation of f = 1/C
 * (followed through: each step is checked against the student's own earlier steps). 1/u and 1/v
 * are in 10⁻² cm⁻¹ (Y_SCALE), so f = 100/C cm.
 */
import { DX } from '../../sim/lensCalc';
import {
  fitLeastSquares,
  lineQuality,
  lineThrough,
  resolutionErrors,
  type XY,
} from '../../sim/linefit';
import { CALC_STEPS, CONFIG, Y_SCALE, type CalcStep, type TableStep } from './content';
import { trialDone, useGame } from './game';
import type { Exp22Trial } from '../../storage/attempt';

const near = (v: number | undefined, want: number, rel: number) =>
  v !== undefined && Number.isFinite(v) && Math.abs(v - want) <= rel * Math.abs(want) + 1e-12;

/** v in the sheets' convention from what was read: −v (real) or y − x (virtual), cm. */
export function vSigned(t: Exp22Trial): number {
  return t.kind === 'real' ? -t.v!.value : t.y!.value - t.x!.value;
}

/** A reading as a point: x = 1/u, y = 1/v (10⁻² cm⁻¹, signed). */
export function pointOf(t: Exp22Trial): XY {
  return { x: Y_SCALE / t.u!.value, y: Y_SCALE / vSigned(t) };
}

/** The finished readings, in the order taken (those with v = 0 cannot be plotted). */
export function columns(g = useGame.getState()): Exp22Trial[] {
  return g.readings.trials.filter((t) => trialDone(t) && t.u!.value > 0 && vSigned(t) !== 0);
}

/** The column the student works by hand: the first reading. */
export function handColumn(g = useGame.getState()): Exp22Trial | null {
  return columns(g)[0] ?? null;
}

export function tableExpected(g = useGame.getState()): Record<TableStep, number> | null {
  const c = handColumn(g);
  if (!c) return null;
  const p = pointOf(c);
  return { invU: p.x, invV: p.y };
}

export function checkTable(entered: Record<string, number>, g = useGame.getState()) {
  const exp = tableExpected(g);
  if (!exp) return { invU: false, invV: false };
  return {
    invU: near(entered.invU, exp.invU, CONFIG.tableTol),
    invV: near(entered.invV, exp.invV, CONFIG.tableTol),
  };
}

/** The table's 1/v typed with the wrong sign (the size right). */
export function signSlip(entered: Record<string, number>, g = useGame.getState()): boolean {
  const exp = tableExpected(g);
  return !!exp && near(-(entered.invV ?? NaN), exp.invV, CONFIG.tableTol);
}

/** The graph's points from the student's own readings. */
export function graphPoints(g = useGame.getState()): XY[] {
  return columns(g).map(pointOf);
}

/** The axes: 1/u from 0 (so C can be read), 1/v round the points and C. */
export function graphExtent(points: readonly XY[]): { x: [number, number]; y: [number, number] } {
  const ys = points.map((p) => p.y);
  const best = fitLeastSquares(points);
  const lo = Math.min(...ys, best ? best.C : Infinity, 0);
  const hi = Math.max(...ys, best ? best.C : -Infinity, 0);
  const xHi = Math.max(...points.map((p) => p.x), 1);
  return {
    x: [0, Math.ceil(xHi * 1.1)],
    y: [Math.floor(lo - 0.5), Math.ceil(hi + 0.5)],
  };
}

/** Where the handles start: a flat line through the middle, for the student to turn. */
export function startHandles(points: readonly XY[]): [XY, XY] {
  const ys = points.map((p) => p.y);
  const xs = points.map((p) => p.x);
  const yMid = Math.round(((Math.max(...ys) + Math.min(...ys)) / 2) * 10) / 10;
  return [
    { x: 0.5, y: yMid },
    { x: Math.round(Math.max(...xs) * 10) / 10, y: yMid },
  ];
}

/** The student's line against the least-squares line. */
export function judgeLine(points: readonly XY[], h: readonly [XY, XY]) {
  const best = fitLeastSquares(points);
  const line = lineThrough(h[0], h[1]);
  if (!best || !line) return null;
  const q = lineQuality(points, line, best);
  return { line, best, quality: q };
}

/**
 * ΔG and ΔC: the least-squares errors, floored by the reading resolution: Δ(1/v) = Δv/v² at the
 * mean |v| (sheet: Δv = 1 mm).
 */
export function lineErrors(points: readonly XY[], g = useGame.getState()) {
  const best = fitLeastSquares(points);
  if (!best) return null;
  const cols = columns(g);
  const meanV = cols.reduce((a, c) => a + Math.abs(vSigned(c)), 0) / Math.max(1, cols.length);
  const floor = meanV > 0 ? resolutionErrors(points, (Y_SCALE * DX) / (meanV * meanV)) : null;
  return { dG: Math.max(best.dG, floor?.dG ?? 0), dC: Math.max(best.dC, floor?.dC ?? 0) };
}

/** Score for the line: full within CONFIG.graph.fullWithin of the best gradient, none from noneFrom. */
export function lineScore(gradientError: number | null): number {
  if (gradientError === null) return 0;
  const e = Math.abs(gradientError);
  const { fullWithin, noneFrom } = CONFIG.graph;
  return Math.max(0, Math.min(1, 1 - (e - fullWithin) / (noneFrom - fullWithin)));
}

/** Expected value of each step, from the handles and the student's own earlier steps. */
export function expectedCalc(g = useGame.getState()): Record<CalcStep, number> | null {
  const { p1, p2, dC } = g.graph;
  if (!p1 || !p2 || dC === null) return null;
  const line = lineThrough(p1, p2);
  if (!line || line.C === 0) return null;
  const e = g.calc.entered;
  const G = e.G ?? line.G;
  const C = e.C ?? p1.y - G * p1.x;
  const f = e.f ?? Y_SCALE / C;
  return {
    G: line.G,
    C: p1.y - G * p1.x,
    f: Y_SCALE / C,
    df: Math.abs(f) * Math.abs(dC / C),
  };
}

/** The calculation straight from the line, ignoring what the student entered. */
export function lineCalc(g = useGame.getState()): Record<CalcStep, number> | null {
  return expectedCalc({ ...g, calc: { ...g.calc, entered: {} } });
}

/** Check each step; Δf worked from the right f counts as well as from the student's own f. */
export function checkCalc(
  entered: Record<string, number>,
  exp: Record<CalcStep, number>,
  line: Record<CalcStep, number> | null = null,
) {
  const ok = {} as Record<CalcStep, boolean>;
  const { rel, errRel } = CONFIG.calcTolerance;
  let correct = 0;
  let firstWrong = -1;
  CALC_STEPS.forEach((s, i) => {
    const good =
      s === 'df'
        ? near(entered[s], exp[s], errRel) || (line !== null && near(entered[s], line[s], errRel))
        : near(entered[s], exp[s], rel);
    ok[s] = good;
    if (good) correct++;
    else if (firstWrong < 0) firstWrong = i;
  });
  return { ok, correct, firstWrong };
}
