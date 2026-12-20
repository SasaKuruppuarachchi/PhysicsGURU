/**
 * Sheet 27 from the student's own readings: the two cooling curves, their gradients at the
 * tangents' temperatures, the tangent times t = (θ₁ − θ₂)/|gradient| and s_l at each temperature.
 * Gradients are in °C per minute (the table's time unit); only t_l/t_w enters s_l.
 */
import { curveAt, liquidSpecificHeat, type CoolPoint } from '../../sim/coolCalc';
import { meanDeviation } from '../../sim/trials';
import type { Exp27Attempt } from '../../storage/attempt';
import { useGame } from './game';
import { CALC_STEPS, CONFIG, S_CALORIMETER, S_WATER, type CalcStep, type RunKind } from './content';

type G = ReturnType<typeof useGame.getState>;

export function pointsOf(kind: RunKind, g: G = useGame.getState()): CoolPoint[] {
  return g.readings[kind].readings.map((r) => ({ t: r.t, temp: r.value }));
}

/** θ_R = (θ′ + θ″)/2 from the student's readings (θ′ alone until θ″ is read). */
export function roomOf(g: G = useGame.getState()): number | null {
  const a = g.readings.room1?.value;
  const b = g.readings.room2?.value;
  if (a === undefined) return b ?? null;
  return b === undefined ? a : (a + b) / 2;
}

/** The curve's gradient at θ, °C/min (a fit to the readings near it), and the time there, min. */
export function curveGradient(
  kind: RunKind,
  theta: number,
  g: G = useGame.getState(),
): { t: number; slope: number } | null {
  const room = roomOf(g) ?? undefined;
  const c = curveAt(pointsOf(kind, g), theta, { room });
  return c ? { t: c.t / 60, slope: c.slope * 60 } : null;
}

/** the time a tangent of this gradient (°C/min) takes from θ′ + h to θ′ − h, min */
export function tangentMinutes(slope: number | null): number | null {
  if (slope === null || !(slope < 0)) return null;
  return (2 * CONFIG.halfRange) / -slope;
}

export interface MassesG {
  m: number;
  m1: number;
  m2: number;
}

/** The student's masses, g (null until all three are read). */
export function massesOf(g: G = useGame.getState()): MassesG | null {
  const r = g.readings;
  const m = r.m?.value;
  const m1 = r.water.mass?.value;
  const m2 = r.liquid.mass?.value;
  return m !== undefined && m1 !== undefined && m2 !== undefined ? { m, m1, m2 } : null;
}

export function sFrom(ms: MassesG, tW: number, tL: number): number | null {
  return liquidSpecificHeat(
    { m: ms.m / 1000, m1: ms.m1 / 1000, m2: ms.m2 / 1000 },
    tW,
    tL,
    S_CALORIMETER,
    S_WATER,
  );
}

/** s_l at each temperature from the student's tangents (null where a tangent is missing). */
export function sValues(g: G = useGame.getState()): (number | null)[] {
  const ms = massesOf(g);
  return g.graph.tangents.map((tg) => {
    const tW = tangentMinutes(tg.w);
    const tL = tangentMinutes(tg.l);
    return ms && tW && tL ? sFrom(ms, tW, tL) : null;
  });
}

/** Mean |gradient error| of the student's tangents against the curves' (share). */
export function gradientError(tangents: Exp27Attempt['graph']['tangents']): number | null {
  const errs: number[] = [];
  for (const tg of tangents) {
    if (tg.w !== null && tg.wTrue) errs.push(Math.abs(tg.w / tg.wTrue - 1));
    if (tg.l !== null && tg.lTrue) errs.push(Math.abs(tg.l / tg.lTrue - 1));
  }
  return errs.length ? errs.reduce((a, b) => a + b, 0) / errs.length : null;
}

/** Score for the tangents: full within CONFIG.graph.fullWithin, none from noneFrom. */
export function graphScore(err: number | null): number {
  if (err === null) return 0;
  const { fullWithin, noneFrom } = CONFIG.graph;
  return Math.max(0, Math.min(1, 1 - (err - fullWithin) / (noneFrom - fullWithin)));
}

/** The value every calculation step should have, from the student's own numbers. */
export function expectedCalc(g: G = useGame.getState()): Record<CalcStep, number> | null {
  const ms = massesOf(g);
  const first = g.graph.tangents[0];
  const tW = tangentMinutes(first?.w ?? null);
  const tL = tangentMinutes(first?.l ?? null);
  const ss = sValues(g);
  if (!ms || !tW || !tL || ss.some((x) => x === null)) return null;
  const md = meanDeviation(ss as number[]);
  if (!md) return null;
  return {
    mw: ms.m1 - ms.m,
    ml: ms.m2 - ms.m,
    ratio: tL / tW,
    s1: ss[0]!,
    mean: md.mean,
    dS: md.meanDeviation,
  };
}

function near(v: number, want: number, tol: { abs?: number; rel?: number }): boolean {
  const lim = Math.max(tol.abs ?? 0, (tol.rel ?? 0) * Math.abs(want));
  return Math.abs(v - want) <= lim + 1e-9;
}

const TOL: Record<CalcStep, { abs?: number; rel?: number }> = {
  mw: CONFIG.calcTolerance.mass,
  ml: CONFIG.calcTolerance.mass,
  ratio: CONFIG.calcTolerance.ratio,
  s1: CONFIG.calcTolerance.S,
  mean: CONFIG.calcTolerance.S,
  dS: CONFIG.calcTolerance.dS,
};

/**
 * Each step against the value it should have from the student's own earlier entries (a slip in
 * one step is not counted again in the next): s₁ from the entered masses and ratio, ΔS from the
 * entered mean.
 */
export function checkCalc(entered: Partial<Record<CalcStep, number>>): Record<CalcStep, boolean> {
  const exp = expectedCalc();
  const out = Object.fromEntries(CALC_STEPS.map((s) => [s, false])) as Record<CalcStep, boolean>;
  if (!exp) return out;
  const ms = massesOf()!;
  const e = (k: CalcStep) => entered[k];
  for (const k of CALC_STEPS) {
    const v = e(k);
    if (v === undefined) continue;
    let want = exp[k];
    if (k === 's1') {
      const mw = e('mw') ?? exp.mw;
      const ml = e('ml') ?? exp.ml;
      const ratio = e('ratio') ?? exp.ratio;
      want = ((ms.m * S_CALORIMETER + mw * S_WATER) * ratio - ms.m * S_CALORIMETER) / ml;
    }
    if (k === 'dS') {
      const mean = e('mean') ?? exp.mean;
      const ss = sValues().map((x, i) => (i === 0 ? (e('s1') ?? x!) : x!));
      want = ss.reduce((a, x) => a + Math.abs(mean - x), 0) / ss.length;
    }
    out[k] = near(v, want, TOL[k]);
  }
  return out;
}
