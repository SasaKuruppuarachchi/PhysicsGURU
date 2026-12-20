/**
 * The calculation checker: every expected value comes from the student's OWN readings, so a
 * careful calculation on poor readings is still marked right (readings are scored separately).
 */
import {
  areaFromMm,
  computeSearleK,
  errorSheetSearleK,
  meanDiameter,
  type SearleReadings,
} from '../../sim/searleCalc';
import { S_WATER } from '../../sim/materials';
import { meanDeviation } from '../../sim/trials';
import { isClose } from '../../sim/calc';
import type { Exp31Attempt } from '../../storage/attempt';
import { CONFIG, calcSteps, type ErrorMethod } from './content';

type Readings = Exp31Attempt['readings'];

/** One occasion's numbers, if it is complete. */
export function trialInputs(r: Readings, i: number): SearleReadings | null {
  const t = r.trials[i];
  if (!r.m1 || !t || !t.m2 || !t.t || !t.theta1 || !t.theta2 || !t.theta3 || !t.theta4) return null;
  return {
    m1: r.m1.value,
    m2: t.m2.value,
    t: t.t.value,
    theta1: t.theta1.value,
    theta2: t.theta2.value,
    theta3: t.theta3.value,
    theta4: t.theta4.value,
  };
}

/** The mean D (mm) and d (mm) as read, or null. */
export function lengths(r: Readings): { D: number; d: number } | null {
  if (r.D.some((x) => x === null) || !r.d) return null;
  return { D: meanDiameter(r.D.map((x) => x!.value)), d: r.d.value };
}

export interface Expected {
  steps: Record<string, number>;
  ks: number[];
  k: number;
  dk: number;
}

/** What every step should be, or null while an occasion is incomplete. */
export function expectedSteps(
  r: Readings,
  trials = r.trials.length,
  method: ErrorMethod = CONFIG.errorMethod,
): Expected | null {
  const L = lengths(r);
  const inputs = Array.from({ length: trials }, (_, i) => trialInputs(r, i));
  if (!L || inputs.some((x) => x === null) || inputs.length === 0) return null;
  const xs = inputs as SearleReadings[];
  const first = computeSearleK(xs[0]!, L.D, L.d, S_WATER);
  const ks = xs.map((x) => computeSearleK(x, L.D, L.d, S_WATER).k);
  // the area in mm², as students write it
  const steps: Record<string, number> = {
    D: L.D,
    area: areaFromMm(L.D) * 1e6,
    flow: first.flow,
  };
  ks.forEach((k, i) => (steps[`k${i + 1}`] = k));
  let k = first.k;
  let dk: number;
  if (trials >= 2 && method === 'meanDeviation') {
    const md = meanDeviation(ks)!;
    k = md.mean;
    dk = md.meanDeviation;
    steps.meanK = k;
  } else dk = errorSheetSearleK(xs[0]!, L.D, L.d, first.k, r.d?.by === 'vernier').dk;
  steps.dk = dk;
  return { steps, ks, k, dk };
}

export function stepOk(step: string, entered: number | undefined, expected: number): boolean {
  if (entered === undefined) return false;
  const t = CONFIG.calcTolerance;
  const tol =
    step === 'D'
      ? t.D
      : step === 'area'
        ? t.area
        : step === 'flow'
          ? t.flow
          : step === 'dk'
            ? t.dk
            : t.k;
  return isClose(entered, expected, 'rel' in tol ? tol.rel : 0, 'abs' in tol ? tol.abs : 0);
}

export interface CalcCheck {
  ok: Record<string, boolean>;
  firstWrong: number;
  correct: number;
}

export function checkCalc(
  entered: Readonly<Record<string, number | undefined>>,
  expected: Expected,
  steps = calcSteps(),
): CalcCheck {
  const ok: Record<string, boolean> = {};
  let firstWrong = -1;
  let correct = 0;
  steps.forEach((s, i) => {
    ok[s] = stepOk(s, entered[s], expected.steps[s] ?? Number.NaN);
    if (ok[s]) correct++;
    else if (firstWrong < 0) firstWrong = i;
  });
  return { ok, firstWrong, correct };
}
