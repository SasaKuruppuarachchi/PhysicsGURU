/**
 * Checks of the student's work: one column of the table (1/R and 1/l) worked by hand, the line on
 * the graph of 1/l against 1/R, and the calculation of r = G/C (followed through: each step is
 * checked against the student's own earlier steps). 1/l is in 10⁻³ cm⁻¹ (Y_SCALE).
 */
import { DL } from '../../sim/potCalc';
import {
  fitLeastSquares,
  lineQuality,
  lineThrough,
  resolutionErrors,
  type XY,
} from '../../sim/linefit';
import { CALC_STEPS, CONFIG, Y_SCALE, type CalcStep, type TableStep } from './content';
import { doneReadings, useGame } from './game';
import type { Exp37Trial } from '../../storage/attempt';

const near = (v: number | undefined, want: number, rel: number) =>
  v !== undefined && Number.isFinite(v) && Math.abs(v - want) <= rel * Math.abs(want) + 1e-12;

/** A reading as a point: x = 1/R (Ω⁻¹), y = 1/l (10⁻³ cm⁻¹). */
export function pointOf(t: Exp37Trial): XY {
  return { x: 1 / t.R, y: Y_SCALE / t.l!.value };
}

/** The finished readings, in the order taken. */
export function columns(g = useGame.getState()): Exp37Trial[] {
  return doneReadings(g).filter((t) => t.R > 0);
}

/** The column the student works by hand: the first reading. */
export function handColumn(g = useGame.getState()): Exp37Trial | null {
  return columns(g)[0] ?? null;
}

export function tableExpected(g = useGame.getState()): Record<TableStep, number> | null {
  const c = handColumn(g);
  if (!c) return null;
  const p = pointOf(c);
  return { invR: p.x, invL: p.y };
}

export function checkTable(entered: Record<string, number>, g = useGame.getState()) {
  const exp = tableExpected(g);
  if (!exp) return { invR: false, invL: false };
  return {
    invR: near(entered.invR, exp.invR, CONFIG.tableTol),
    invL: near(entered.invL, exp.invL, CONFIG.tableTol),
  };
}

/** The graph's points from the student's own readings. */
export function graphPoints(g = useGame.getState()): XY[] {
  return columns(g).map(pointOf);
}

/** The axes: 1/R from 0 (so the intercept C can be read), 1/l round the points and C. */
export function graphExtent(points: readonly XY[]): { x: [number, number]; y: [number, number] } {
  const ys = points.map((p) => p.y);
  const best = fitLeastSquares(points);
  const lo = Math.min(...ys, best ? best.C : Infinity);
  const hi = Math.max(...ys);
  const xHi = Math.max(...points.map((p) => p.x), 0.1);
  const step = 0.1;
  return {
    x: [0, Math.ceil((xHi * 1.1) / 0.02) * 0.02],
    y: [Math.floor((lo - 0.05) / step) * step, Math.ceil((hi + 0.05) / step) * step],
  };
}

/** Where the handles start: a flat line through the middle, for the student to turn. */
export function startHandles(points: readonly XY[]): [XY, XY] {
  const ys = points.map((p) => p.y);
  const xs = points.map((p) => p.x);
  const yMid = Math.round(((Math.max(...ys) + Math.min(...ys)) / 2) * 100) / 100;
  return [
    { x: 0.01, y: yMid },
    { x: Math.round(Math.max(...xs) * 100) / 100, y: yMid },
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
 * ΔG and ΔC: the least-squares errors, floored by the reading resolution: Δ(1/l) = Δl/l² at the
 * mean l (sheet: Δl = 0.5 mm).
 */
export function lineErrors(points: readonly XY[], g = useGame.getState()) {
  const best = fitLeastSquares(points);
  if (!best) return null;
  const cols = columns(g);
  const meanL = cols.reduce((a, c) => a + c.l!.value, 0) / Math.max(1, cols.length);
  const floor = meanL > 0 ? resolutionErrors(points, (Y_SCALE * DL) / (meanL * meanL)) : null;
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
  const { p1, p2, dG, dC } = g.graph;
  if (!p1 || !p2 || dG === null || dC === null) return null;
  const line = lineThrough(p1, p2);
  if (!line || !(line.G > 0)) return null;
  const e = g.calc.entered;
  const G = e.G ?? line.G;
  const C = e.C ?? p1.y - G * p1.x;
  const r = e.r ?? G / C;
  return {
    G: line.G,
    C: p1.y - G * p1.x,
    r: G / C,
    dr: Math.abs(r) * (Math.abs(dG / G) + Math.abs(dC / C)),
  };
}

/** The calculation straight from the line, ignoring what the student entered. */
export function lineCalc(g = useGame.getState()): Record<CalcStep, number> | null {
  return expectedCalc({ ...g, calc: { ...g.calc, entered: {} } });
}

/** Check each step; Δr worked from the right r counts as well as from the student's own r. */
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
      s === 'dr'
        ? near(entered[s], exp[s], errRel) || (line !== null && near(entered[s], line[s], errRel))
        : near(entered[s], exp[s], rel);
    ok[s] = good;
    if (good) correct++;
    else if (firstWrong < 0) firstWrong = i;
  });
  return { ok, correct, firstWrong };
}
