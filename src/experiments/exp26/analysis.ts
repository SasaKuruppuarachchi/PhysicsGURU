/**
 * Pure helpers for stages 8–9: the student's θ–t graph and the calculation checker. Everything is
 * computed from the student's OWN readings, so a careful calculation on poor readings is still
 * marked right (the readings are scored separately).
 */
import {
  computeError,
  computeS,
  fitLine,
  isClose,
  type CoolingFit,
  type ErrorFormula,
} from '../../sim/calc';
import { S_COPPER_CALORIMETER, S_WATER } from '../../sim/materials';
import type { AttemptRecord, TimedReading } from '../../storage/attempt';
import { CALC_STEPS, CONFIG, type CalcStep } from './content';

type Readings = AttemptRecord['readings'];

export const CONSTANTS = { Sw: S_WATER, Sc: S_COPPER_CALORIMETER };

/** Highest entered reading (first one if several are equal). */
export function tableMax(table: readonly TimedReading[]): TimedReading | null {
  let best: TimedReading | null = null;
  for (const p of table) if (!best || p.value > best.value) best = p;
  return best;
}

/** Is the point at time t one of the highest readings? */
export function isMaxPoint(table: readonly TimedReading[], t: number): boolean {
  const max = tableMax(table);
  const p = table.find((x) => x.t === t);
  return !!max && !!p && p.value === max.value;
}

/** Least-squares cooling line through the chosen points (student's values). */
export function coolingFit(
  table: readonly TimedReading[],
  ts: readonly number[],
): CoolingFit | null {
  const pts = table.filter((p) => ts.includes(p.t)).map((p) => ({ t: p.t, theta: p.value }));
  return fitLine(pts);
}

/** What a careful student would choose: the straight cooling part, from 60 s after the peak. */
export function idealCoolingPoints(table: readonly TimedReading[]): number[] {
  const max = tableMax(table);
  if (!max) return [];
  const late = table.filter((p) => p.t >= max.t + 60).map((p) => p.t);
  return late.length >= 2 ? late : table.filter((p) => p.t > max.t).map((p) => p.t);
}

export interface CalcInputs {
  m1: number;
  m2: number;
  m3: number;
  thetaR: number;
  thetaS: number;
  thetaM: number;
}

export function calcInputs(r: Readings, thetaM: number | null): CalcInputs | null {
  if (!r.m1 || !r.m2 || !r.m3 || !r.thetaR || r.thetaS === null || thetaM === null) return null;
  return {
    m1: r.m1.value,
    m2: r.m2.value,
    m3: r.m3.value,
    thetaR: r.thetaR.value,
    thetaS: r.thetaS,
    thetaM,
  };
}

/** The value every calculation step should have, from the student's own numbers. */
export function expectedSteps(
  x: CalcInputs,
  formula: ErrorFormula = CONFIG.errorFormula,
): Record<CalcStep, number> {
  const r = { m1: x.m1, m2: x.m2, m3: x.m3, thetaR: x.thetaR, thetaS: x.thetaS };
  const i = computeS(r, x.thetaM, CONSTANTS);
  const e = computeError(formula, r, x.thetaM, i.S, CONSTANTS);
  return {
    sampleMass: i.sampleMass,
    waterMass: i.waterMass,
    sampleFall: i.sampleFall,
    waterRise: i.waterRise,
    S: i.S,
    dS: e.dS,
  };
}

export function stepOk(step: CalcStep, entered: number | undefined, expected: number): boolean {
  if (entered === undefined) return false;
  const tol = CONFIG.calcTolerance[step] ?? {};
  return isClose(entered, expected, tol.rel ?? 0, tol.abs ?? 0);
}

export interface CalcCheck {
  ok: Record<CalcStep, boolean>;
  /** index of the first wrong step, −1 when all are right */
  firstWrong: number;
  correct: number;
}

export function checkCalc(
  entered: Partial<Record<CalcStep, number>>,
  expected: Record<CalcStep, number>,
): CalcCheck {
  const ok = {} as Record<CalcStep, boolean>;
  let firstWrong = -1;
  let correct = 0;
  CALC_STEPS.forEach((s, i) => {
    ok[s] = stepOk(s, entered[s], expected[s]);
    if (ok[s]) correct++;
    else if (firstWrong < 0) firstWrong = i;
  });
  return { ok, firstWrong, correct };
}
