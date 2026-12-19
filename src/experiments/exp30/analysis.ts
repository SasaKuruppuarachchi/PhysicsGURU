/**
 * What the calculation should give from the student's own readings (sheet 30), and the step
 * checker. With several trials T₁ and T₂ are the means of the trials' readings.
 */
import { computeRH, type DewResult } from '../../sim/dewCalc';
import type { Exp30Attempt } from '../../storage/attempt';
import { CALC_STEPS, CONFIG, stepKind, type CalcStep } from './content';

type Readings = Exp30Attempt['readings'];

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

export interface Expected {
  steps: Record<CalcStep, number>;
  result: DewResult;
  /** the temperature each table look-up is for, °C */
  lookupAt: Partial<Record<CalcStep, number>>;
}

export function expectedSteps(r: Readings, pairing = CONFIG.pairing): Expected | null {
  const done = r.trials.filter((t) => t.T1 && t.T2);
  if (!r.theta1 || !r.theta2 || done.length === 0) return null;
  const res = computeRH(
    {
      T1: mean(done.map((t) => t.T1!.value)),
      T2: mean(done.map((t) => t.T2!.value)),
      theta1: r.theta1.value,
      theta2: r.theta2.value,
    },
    pairing,
  );
  const s = pairing === 'sheet' ? 1 : -1;
  return {
    steps: Object.fromEntries(CALC_STEPS.map((k) => [k, res[k]])) as Record<CalcStep, number>,
    result: res,
    lookupAt: {
      Pd: res.T,
      Ps: res.theta,
      PdHi: res.T + res.dT,
      PsHi: res.theta + s * res.dTheta,
      PdLo: res.T - res.dT,
      PsLo: res.theta - s * res.dTheta,
    },
  };
}

export function stepOk(step: CalcStep, entered: number | undefined, expected: number): boolean {
  if (entered === undefined || !Number.isFinite(expected)) return false;
  return Math.abs(entered - expected) <= CONFIG.calcTolerance[stepKind(step)].abs;
}

export interface CalcCheck {
  ok: Record<string, boolean>;
  firstWrong: number;
  correct: number;
}

export function checkCalc(
  entered: Readonly<Record<string, number | undefined>>,
  expected: Expected,
): CalcCheck {
  const ok: Record<string, boolean> = {};
  let firstWrong = -1;
  let correct = 0;
  CALC_STEPS.forEach((s, i) => {
    ok[s] = stepOk(s, entered[s], expected.steps[s]);
    if (ok[s]) correct++;
    else if (firstWrong < 0) firstWrong = i;
  });
  return { ok, firstWrong, correct };
}
