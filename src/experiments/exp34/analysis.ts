/**
 * Checks of the student's work: the first column of the table worked by hand (mean l and Rθ),
 * the line on the graph of Rθ against θ, and the calculation (followed through: each step is
 * checked against the student's own earlier steps).
 */
import {
  alphaPoints,
  columnPoint,
  pointSigma,
  rTheta,
  type AlphaColumn,
} from '../../sim/alphaCalc';
import {
  fitLeastSquares,
  lineQuality,
  lineThrough,
  resolutionErrors,
  type XY,
} from '../../sim/linefit';
import type { Exp34Trial } from '../../storage/attempt';
import { CALC_STEPS, CONFIG, type CalcStep } from './content';
import { doneReadings, useGame, type GameState } from './game';

const near = (v: number | undefined, want: number, rel: number) =>
  v !== undefined && Number.isFinite(v) && Math.abs(v - want) <= rel * Math.abs(want) + 1e-12;

const reading = (t: Exp34Trial) => ({ theta: t.theta!.value, l: t.l!.value, R: t.R });

/** The calculation table's columns: one per temperature, rising reading with its falling one. */
export function columns(g: Pick<GameState, 'readings'> = useGame.getState()): AlphaColumn[] {
  const done = doneReadings(g as GameState);
  const cols: AlphaColumn[] = [];
  const byTarget = new Map<number | null, AlphaColumn>();
  for (const t of done) {
    if (t.dir === 'up') {
      const c: AlphaColumn = { up: reading(t), down: null };
      cols.push(c);
      byTarget.set(t.target, c);
    } else {
      const c = byTarget.get(t.target);
      if (c) c.down = reading(t);
    }
  }
  return cols;
}

/** The column worked by hand: the first with both readings (else the first). */
export function handColumn(g: Pick<GameState, 'readings'> = useGame.getState()) {
  const cols = columns(g);
  // a column with l and l′ at the same R (mean l is meaningful), else any with both
  return (
    cols.find((c) => c.down && c.down.R === c.up.R) ?? cols.find((c) => c.down) ?? cols[0] ?? null
  );
}

/** The hand-worked column: the mean l and Rθ = R·l/(100 − l). */
export function tableExpected(g: Pick<GameState, 'readings'> = useGame.getState()) {
  const c = handColumn(g);
  if (!c) return null;
  const p = columnPoint(c);
  return { meanL: p.l, Rtheta: p.Rtheta };
}

export function checkTable(entered: Record<string, number>, g = useGame.getState()) {
  const exp = tableExpected(g);
  if (!exp) return { meanL: false, Rtheta: false };
  return {
    meanL: near(entered.meanL, exp.meanL, CONFIG.tableTol),
    Rtheta: near(entered.Rtheta, exp.Rtheta, CONFIG.tableTol),
  };
}

/** The graph's points from the student's own readings (θ, Rθ). */
export function graphPoints(g = useGame.getState()): XY[] {
  return alphaPoints(columns(g));
}

/** The axes: θ from 0 (so the intercept R₀ can be read) to 80 °C, Rθ round the points. */
export function graphExtent(points: readonly XY[]): { x: [number, number]; y: [number, number] } {
  const ys = points.map((p) => p.y);
  const best = fitLeastSquares(points);
  const lo = Math.min(...ys, best ? best.C : Infinity);
  const hi = Math.max(...ys);
  const step = 5;
  return {
    x: [0, 80],
    y: [Math.floor((lo - 2) / step) * step, Math.ceil((hi + 2) / step) * step],
  };
}

/** Where the handles start: a flat line through the middle, for the student to turn. */
export function startHandles(points: readonly XY[]): [XY, XY] {
  const ys = points.map((p) => p.y);
  const yMid = Math.round((Math.max(...ys) + Math.min(...ys)) / 2);
  return [
    { x: 10, y: yMid },
    { x: 70, y: yMid },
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

/** ΔG and ΔC: the least-squares errors, floored by the reading resolution (sheet: Δl, Δθ). */
export function lineErrors(points: readonly XY[], g = useGame.getState()) {
  const best = fitLeastSquares(points);
  if (!best) return null;
  const c = handColumn(g);
  const sigma = c ? pointSigma(c.up.R, c.up.l, best.G) : 0;
  const floor = sigma > 0 ? resolutionErrors(points, sigma) : null;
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
  const alpha = e.alpha ?? G / C;
  return {
    G: line.G,
    C: p1.y - G * p1.x,
    alpha: G / C,
    dAlpha: Math.abs(alpha) * (Math.abs(dG / G) + Math.abs(dC / C)),
  };
}

/** The calculation straight from the line, ignoring what the student entered. */
export function lineCalc(g = useGame.getState()): Record<CalcStep, number> | null {
  return expectedCalc({ ...g, calc: { ...g.calc, entered: {} } });
}

/** Check each step; Δα worked from the right α counts as well as from the student's own α. */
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
      s === 'dAlpha'
        ? near(entered[s], exp[s], errRel) || (line !== null && near(entered[s], line[s], errRel))
        : near(entered[s], exp[s], rel);
    ok[s] = good;
    if (good) correct++;
    else if (firstWrong < 0) firstWrong = i;
  });
  return { ok, correct, firstWrong };
}

export { rTheta };
