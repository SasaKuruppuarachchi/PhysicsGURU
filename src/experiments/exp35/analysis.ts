/**
 * Checks of the student's work: E₁/E₂ from circuits (a) and (b) worked by hand, the line on the
 * graph of l₂″ against l₁″, and the graph method's calculation (followed through: each step is
 * checked against the student's own earlier steps).
 */
import { DL, ratioA, ratioB, ratioFromG } from '../../sim/potCalc';
import { fitThroughOrigin, lineQuality, lineThrough, type XY } from '../../sim/linefit';
import { CALC_STEPS, CONFIG, RATIO_STEPS, type CalcStep, type RatioStep } from './content';
import { lengthOf, pairs, useGame } from './game';

const near = (v: number | undefined, want: number, rel: number) =>
  v !== undefined && Number.isFinite(v) && Math.abs(v - want) <= rel * Math.abs(want) + 1e-12;

/** The four lengths of circuits (a) and (b). */
export function abLengths(g = useGame.getState()) {
  return {
    l1: lengthOf('a', 'C', g),
    l2: lengthOf('a', 'D', g),
    l1p: lengthOf('b', 'C', g),
    l2p: lengthOf('b', 'D', g),
  };
}

/** E₁/E₂ and its error from (a) and (b), from the student's own lengths. */
export function ratiosExpected(g = useGame.getState()): Record<RatioStep, number> | null {
  const { l1, l2, l1p, l2p } = abLengths(g);
  if (l1 === null || l2 === null || l1p === null || l2p === null) return null;
  const a = ratioA(l1, l2);
  const b = ratioB(l1p, l2p);
  if (!a || !b) return null;
  // the error worked from the student's own ratio counts too
  const e = g.ratios.entered;
  const ra = e.a ?? a.ratio;
  const rb = e.b ?? b.ratio;
  return {
    a: a.ratio,
    dA: (DL / l1 + DL / l2) * ra,
    b: b.ratio,
    dB: (DL / l1p + (2 * DL) / (l1p - l2p)) * rb,
  };
}

export function checkRatios(entered: Record<string, number>, g = useGame.getState()) {
  const exp = ratiosExpected(g);
  // Δ worked from the right ratio counts as well as from the student's own (T27)
  const right = ratiosExpected({ ...g, ratios: { ...g.ratios, entered: {} } });
  const ok = {} as Record<RatioStep, boolean>;
  let correct = 0;
  for (const s of RATIO_STEPS) {
    const rel = s === 'a' || s === 'b' ? CONFIG.calcTolerance.rel : CONFIG.calcTolerance.errRel;
    ok[s] =
      !!exp && (near(entered[s], exp[s], rel) || (!!right && near(entered[s], right[s], rel)));
    if (ok[s]) correct++;
  }
  return { ok, correct };
}

/**
 * The graph's points from the student's own pairs (x = l₁″, y = l₂″, cm), and the origin: the
 * law l₂″ = G·l₁″ goes through it (T26). The origin adds nothing to the fit through the origin.
 */
export function graphPoints(g = useGame.getState()): XY[] {
  return [{ x: 0, y: 0 }, ...pairs(g).map((p) => ({ x: p.x, y: p.y }))];
}

/** The axes from the origin, just past the points (the axis code adds its margin). */
export function graphExtent(points: readonly XY[]): { x: [number, number]; y: [number, number] } {
  const hi = Math.max(...points.map((p) => p.y), 10);
  const right = Math.max(...points.map((p) => p.x), 100);
  return { x: [0, right], y: [0, hi] };
}

/** Where the handles start: a flat line low on the graph, for the student to turn. */
export function startHandles(points: readonly XY[]): [XY, XY] {
  const ys = points.map((p) => p.y);
  const yMid = Math.round((Math.max(...ys) + Math.min(...ys)) / 2);
  return [
    { x: 50, y: yMid },
    { x: 350, y: yMid },
  ];
}

/** The student's line against the least-squares line through the origin. */
export function judgeLine(points: readonly XY[], h: readonly [XY, XY]) {
  const best = fitThroughOrigin(points);
  const line = lineThrough(h[0], h[1]);
  if (!best || !line) return null;
  const q = lineQuality(points, line, best);
  return { line, best, quality: q };
}

/**
 * ΔG: the least-squares error of the line through the origin, floored by the reading resolution
 * (sheet: Δl = 0.5 mm): σ/√Σx² for a line through the origin.
 */
export function lineErrors(points: readonly XY[]) {
  const best = fitThroughOrigin(points);
  if (!best) return null;
  const sxx = points.reduce((a, p) => a + p.x * p.x, 0);
  const floor = sxx > 0 ? DL / Math.sqrt(sxx) : 0;
  return { dG: Math.max(best.dG, floor), dC: 0 };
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
  if (!line || !(line.G > 0 && line.G < 1)) return null;
  const e = g.calc.entered;
  const G = e.G ?? line.G;
  const ratio = e.ratio ?? 1 / (1 - G);
  return {
    G: line.G,
    ratio: 1 / (1 - G),
    dRatio: (Math.abs(dG) / (1 - G)) * ratio,
  };
}

/** The calculation straight from the line, ignoring what the student entered. */
export function lineCalc(g = useGame.getState()): Record<CalcStep, number> | null {
  return expectedCalc({ ...g, calc: { ...g.calc, entered: {} } });
}

/** Check each step; Δ worked from the right ratio counts as well as from the student's own. */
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
      s === 'dRatio'
        ? near(entered[s], exp[s], errRel) || (line !== null && near(entered[s], line[s], errRel))
        : near(entered[s], exp[s], rel);
    ok[s] = good;
    if (good) correct++;
    else if (firstWrong < 0) firstWrong = i;
  });
  return { ok, correct, firstWrong };
}

export { ratioFromG };
