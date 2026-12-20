/**
 * Checks of the student's work: the first column of the table worked by hand (h = M − P on the
 * way up and down, and their mean hθ), the line on the graph of hθ against θ, and the calculation
 * (followed through: each step is checked against the student's own earlier steps).
 */
import { columnPoint, pointSigma, type GasColumn, type GasReading } from '../../sim/gasCalc';
import {
  fitLeastSquares,
  lineQuality,
  lineThrough,
  resolutionErrors,
  type XY,
} from '../../sim/linefit';
import type { Exp25Trial } from '../../storage/attempt';
import { CALC_STEPS, CONFIG, type CalcStep } from './content';
import { doneReadings, hOf, useGame, type GameState } from './game';

const near = (v: number | undefined, want: number, rel: number) =>
  v !== undefined && Number.isFinite(v) && Math.abs(v - want) <= rel * Math.abs(want) + 1e-12;

/** the barometer's uncertainty, mm [sheet: Δh = 0.1 mm] */
export const D_ATMOSPHERE = 0.1;

type G = Pick<GameState, 'readings'>;

const reading = (t: Exp25Trial, g: G): GasReading => ({
  theta: t.theta!.value,
  h: hOf(t, g as GameState) ?? 0,
});

/** The calculation table's columns: one per temperature, rising reading with its falling one. */
export function columns(g: G = useGame.getState()): GasColumn[] {
  if (!g.readings.pointer) return [];
  const done = doneReadings(g as GameState);
  const cols: GasColumn[] = [];
  const byTarget = new Map<number | null, GasColumn>();
  for (const t of done) {
    if (t.dir === 'up') {
      const c: GasColumn = { up: reading(t, g), down: null };
      cols.push(c);
      byTarget.set(t.target, c);
    } else {
      const c = byTarget.get(t.target);
      if (c) c.down = reading(t, g);
    }
  }
  return cols;
}

/** The column worked by hand: the first with both readings (else the first). */
export function handColumn(g: G = useGame.getState()): GasColumn | null {
  const cols = columns(g);
  return cols.find((c) => c.down) ?? cols[0] ?? null;
}

/** The trials of the hand column (for M and M′ as read). */
export function handTrials(
  g: G = useGame.getState(),
): { up: Exp25Trial; down: Exp25Trial | null } | null {
  if (!g.readings.pointer) return null;
  const done = doneReadings(g as GameState);
  const ups = done.filter((t) => t.dir === 'up');
  const downOf = (u: Exp25Trial) =>
    done.find((t) => t.dir === 'down' && t.target === u.target) ?? null;
  const up = ups.find((u) => downOf(u)) ?? ups[0];
  return up ? { up, down: downOf(up) } : null;
}

/** The hand-worked column: h, h′ (when there is a falling reading) and hθ. */
export function tableExpected(g: G = useGame.getState()) {
  const c = handColumn(g);
  if (!c) return null;
  const p = columnPoint(c);
  return { h: c.up.h, hDash: c.down?.h ?? null, hTheta: p.y };
}

export const TABLE_STEPS = ['h', 'hDash', 'hTheta'] as const;
export type TableStep = (typeof TABLE_STEPS)[number];

export function checkTable(entered: Record<string, number>, g = useGame.getState()) {
  const exp = tableExpected(g);
  const ok = { h: false, hDash: false, hTheta: false };
  if (!exp) return ok;
  // whole millimetres: an absolute tolerance of half a millimetre
  const close = (v: number | undefined, want: number) =>
    v !== undefined &&
    Number.isFinite(v) &&
    Math.abs(v - want) <= 0.05 + CONFIG.tableTol * Math.abs(want);
  ok.h = close(entered.h, exp.h);
  ok.hDash = exp.hDash === null || close(entered.hDash, exp.hDash);
  ok.hTheta = close(entered.hTheta, exp.hTheta);
  return ok;
}

/** The graph's points from the student's own readings (θ, hθ). */
export function graphPoints(g = useGame.getState()): XY[] {
  return columns(g).map(columnPoint);
}

/** The axes: θ from 0 (so the intercept C = h₀ can be read) to 80 °C, hθ round the points. */
export function graphExtent(points: readonly XY[]): { x: [number, number]; y: [number, number] } {
  const ys = points.map((p) => p.y);
  const best = fitLeastSquares(points);
  const lo = Math.min(...ys, best ? best.C : Infinity, 0);
  const hi = Math.max(...ys);
  const step = 20;
  return {
    x: [0, 80],
    y: [Math.floor((lo - 5) / step) * step, Math.ceil((hi + 5) / step) * step],
  };
}

/** Where the handles start: a flat line through the middle, for the student to turn. */
export function startHandles(points: readonly XY[]): [XY, XY] {
  const ys = points.map((p) => p.y);
  const yMid = Math.round((Math.max(...ys) + Math.min(...ys)) / 2);
  return [
    { x: 15, y: yMid },
    { x: 75, y: yMid },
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

/** ΔG and ΔC: the least-squares errors, floored by the reading resolution (sheet: Δθ, Δh). */
export function lineErrors(points: readonly XY[]) {
  const best = fitLeastSquares(points);
  if (!best) return null;
  const floor = resolutionErrors(points, pointSigma(best.G));
  return { dG: Math.max(best.dG, floor?.dG ?? 0), dC: Math.max(best.dC, floor?.dC ?? 0) };
}

/** Score for the line: full within CONFIG.graph.fullWithin of the best gradient, none from noneFrom. */
export function lineScore(gradientError: number | null): number {
  if (gradientError === null) return 0;
  const e = Math.abs(gradientError);
  const { fullWithin, noneFrom } = CONFIG.graph;
  return Math.max(0, Math.min(1, 1 - (e - fullWithin) / (noneFrom - fullWithin)));
}

/** Expected value of each step, from the handles, the barometer and the student's own steps. */
export function expectedCalc(g = useGame.getState()): Record<CalcStep, number> | null {
  const { p1, p2, dG, dC } = g.graph;
  const atm = g.readings.atmosphere?.value;
  if (!p1 || !p2 || dG === null || dC === null || atm === undefined) return null;
  const line = lineThrough(p1, p2);
  if (!line || !(line.G > 0)) return null;
  const e = g.calc.entered;
  const G = e.G ?? line.G;
  const C = e.C ?? p1.y - G * p1.x;
  const p0 = atm + C;
  const gamma = e.gamma ?? G / p0;
  return {
    G: line.G,
    C: p1.y - G * p1.x,
    gamma: G / p0,
    dGamma: Math.abs(gamma) * (Math.abs(dG / G) + D_ATMOSPHERE / p0 + Math.abs(dC) / p0),
  };
}

/** The calculation straight from the line, ignoring what the student entered. */
export function lineCalc(g = useGame.getState()): Record<CalcStep, number> | null {
  return expectedCalc({ ...g, calc: { ...g.calc, entered: {} } });
}

/** Check each step; ΔγV worked from the right γV counts as well as from the student's own. C is
 * checked to the millimetre (it can be near 0, where a relative check is too strict). */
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
    const v = entered[s];
    const good =
      s === 'dGamma'
        ? near(v, exp[s], errRel) || (line !== null && near(v, line[s], errRel))
        : s === 'C'
          ? v !== undefined &&
            Number.isFinite(v) &&
            Math.abs(v - exp.C) <= Math.max(0.5, rel * Math.abs(exp.C))
          : near(v, exp[s], rel);
    ok[s] = good;
    if (good) correct++;
    else if (firstWrong < 0) firstWrong = i;
  });
  return { ok, correct, firstWrong };
}
