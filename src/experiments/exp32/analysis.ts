/**
 * Checks of the student's work: the line on the graph of I against V, and the calculation
 * (followed through: each step is checked against the student's own earlier steps).
 */
import { viPoints } from '../../sim/viCalc';
import { VI_PARAMS } from '../../sim/viParams';
import {
  fitLeastSquares,
  lineQuality,
  lineThrough,
  resolutionErrors,
  type XY,
} from '../../sim/linefit';
import { divisionOf } from '../../sim/viLab';
import { CALC_STEPS, CONFIG, type CalcStep } from './content';
import { doneReadings, useGame } from './game';

export const R1 = VI_PARAMS.R1;

/** The graph's points from the student's own readings: x = V (mV), y = I (mA). */
export function graphPoints(g = useGame.getState()): XY[] {
  return viPoints(doneReadings(g));
}

/**
 * ΔG and ΔC from the reading uncertainty alone (a floor when the points lie on a line to the
 * reading resolution): half a division of each meter on its larger range, the V part carried
 * onto I through the gradient.
 */
export function readingErrors(points: readonly XY[], G: number) {
  const sI = divisionOf('amm', 1) / 2;
  const sV = divisionOf('volt', 1) / 2;
  return resolutionErrors(points, Math.hypot(sI, G * sV));
}

/** Where the least-squares line meets the axes (so the axes reach both intercepts). */
export function graphExtent(points: readonly XY[]): XY | undefined {
  const f = fitLeastSquares(points);
  if (!f || !(f.G < 0) || !(f.C > 0)) return undefined;
  return { x: -f.C / f.G, y: f.C };
}

/** Where the handles start: a flat line through the middle, for the student to turn. */
export function startHandles(points: readonly XY[]): [XY, XY] {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const xMax = Math.max(...xs);
  const yMid = (Math.max(...ys) + Math.min(...ys)) / 2;
  const r = (v: number) => Number(v.toPrecision(2));
  return [
    { x: r(xMax * 0.15), y: r(yMid) },
    { x: r(xMax * 0.95), y: r(yMid) },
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

/** Score for the line: full within CONFIG.graph.fullWithin of the best gradient, none from noneFrom. */
export function lineScore(gradientError: number | null): number {
  if (gradientError === null) return 0;
  const e = Math.abs(gradientError);
  const { fullWithin, noneFrom } = CONFIG.graph;
  return Math.max(0, Math.min(1, 1 - (e - fullWithin) / (noneFrom - fullWithin)));
}

/**
 * Expected value of each step, from the handles and the student's own earlier steps. G is the
 * size of the gradient (the sheet writes I = −G V + C); a negative G entered counts as its size.
 */
export function expectedCalc(g = useGame.getState()): Record<CalcStep, number> | null {
  const { p1, p2, dG, dC } = g.graph;
  if (!p1 || !p2 || dG === null || dC === null) return null;
  const line = lineThrough(p1, p2);
  if (!line || !(line.G < 0)) return null;
  const e = g.calc.entered;
  const Gl = -line.G;
  const G = e.G !== undefined ? Math.abs(e.G) : Gl;
  const C = e.C ?? p1.y + G * p1.x;
  const r = e.r ?? 1 / G - R1;
  const E = e.E ?? C / G / 1000;
  return {
    G: Gl,
    C: p1.y + G * p1.x,
    r: 1 / G - R1,
    E: C / G / 1000,
    dr: CONFIG.drFormula === 'exact' ? Math.abs(dG) / (G * G) : Math.abs(r * (dG / G)),
    dE: (Math.abs(dC / C) + Math.abs(dG / G)) * E,
  };
}

const near = (v: number | undefined, want: number, rel: number, abs = 0) =>
  v !== undefined && Number.isFinite(v) && Math.abs(v - want) <= rel * Math.abs(want) + abs + 1e-12;

/** The calculation straight from the line, ignoring what the student entered (no follow-through). */
export function lineCalc(g = useGame.getState()): Record<CalcStep, number> | null {
  return expectedCalc({ ...g, calc: { ...g.calc, entered: {} } });
}

/**
 * Check each step against the follow-through value. An error (Δr, ΔE) worked from the right r or
 * E counts too, so a slip in E does not also mark a correct ΔE wrong.
 */
export function checkCalc(
  entered: Record<string, number>,
  exp: Record<CalcStep, number>,
  line: Record<CalcStep, number> | null = null,
) {
  const ok = {} as Record<CalcStep, boolean>;
  const { rel, rAbs, errRel } = CONFIG.calcTolerance;
  let correct = 0;
  let firstWrong = -1;
  CALC_STEPS.forEach((s, i) => {
    const v = s === 'G' && entered.G !== undefined ? Math.abs(entered.G) : entered[s];
    const good =
      s === 'r'
        ? near(v, exp.r, rel, rAbs)
        : s === 'dr' || s === 'dE'
          ? near(v, exp[s], errRel) || (line !== null && near(v, line[s], errRel))
          : near(v, exp[s], rel);
    ok[s] = good;
    if (good) correct++;
    else if (firstWrong < 0) firstWrong = i;
  });
  return { ok, correct, firstWrong };
}
