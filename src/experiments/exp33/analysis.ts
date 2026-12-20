/**
 * Checks of the student's work: the first table row, the line on the graph, and the calculation
 * (followed through: each step is checked against the student's own earlier steps).
 */
import { bridgePoints } from '../../sim/bridgeCalc';
import { fitLeastSquares, lineQuality, lineThrough, type XY } from '../../sim/linefit';
import { CALC_STEPS, CONFIG, type CalcStep } from './content';
import { doneReadings, useGame, type GameState } from './game';

const near = (v: number | undefined, want: number, rel: number) =>
  v !== undefined && Number.isFinite(v) && Math.abs(v - want) <= rel * Math.abs(want) + 1e-12;

/** The first row of the table: 1/R′ and 1/l from the first balance. */
export function tableExpected(g: Pick<GameState, 'readings'> = useGame.getState()) {
  const first = g.readings.trials.find((t) => t.l);
  if (!first?.l) return null;
  return { invRp: 1 / first.Rp, invL: 1 / first.l.value };
}

export function checkTable(entered: Record<string, number>, g = useGame.getState()) {
  const exp = tableExpected(g);
  if (!exp) return { invRp: false, invL: false };
  return {
    invRp: near(entered.invRp, exp.invRp, CONFIG.tableTol),
    invL: near(entered.invL, exp.invL, CONFIG.tableTol),
  };
}

/** The graph's points from the student's own readings. */
export function graphPoints(g = useGame.getState()): XY[] {
  return bridgePoints(doneReadings(g));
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

/** Expected value of each step, from the handles and the student's own earlier steps. */
export function expectedCalc(g = useGame.getState()): Record<CalcStep, number> | null {
  const { p1, p2, dG } = g.graph;
  if (!p1 || !p2 || dG === null) return null;
  const line = lineThrough(p1, p2);
  if (!line) return null;
  const e = g.calc.entered;
  const G = e.G ?? line.G;
  const R = e.R ?? 100 * G;
  return {
    G: line.G,
    C: p1.y - (e.G ?? line.G) * p1.x,
    R: 100 * G,
    dR: Math.abs(dG / G) * R,
  };
}

export function checkCalc(entered: Record<string, number>, exp: Record<CalcStep, number>) {
  const ok = {} as Record<CalcStep, boolean>;
  let correct = 0;
  let firstWrong = -1;
  CALC_STEPS.forEach((s, i) => {
    // C is small (about 0.01): checked to a tenth of the snap of the y axis instead of 1 %
    const good =
      s === 'C'
        ? entered.C !== undefined && Math.abs(entered.C - exp.C) <= 0.0002 + 0.01 * Math.abs(exp.C)
        : near(entered[s], exp[s], CONFIG.calcTolerance.rel);
    ok[s] = good;
    if (good) correct++;
    else if (firstWrong < 0) firstWrong = i;
  });
  return { ok, correct, firstWrong };
}
