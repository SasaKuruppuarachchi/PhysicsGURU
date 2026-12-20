/**
 * The calculation checker: every expected value comes from the student's OWN readings, so a
 * careful calculation on poor readings is still marked right (readings are scored separately).
 */
import { computeSteamL, errorSheetSteamL, type SteamReadings } from '../../sim/steamCalc';
import { STEAM_CONSTANTS } from '../../sim/steamProcedure';
import { meanDeviation } from '../../sim/trials';
import { isClose } from '../../sim/calc';
import type { Exp29Attempt } from '../../storage/attempt';
import { CONFIG, calcSteps, type ErrorMethod } from './content';

type Readings = Exp29Attempt['readings'];

/** One trial's numbers, if it is complete. */
export function trialInputs(r: Readings, i: number): SteamReadings | null {
  const t = r.trials[i];
  if (!r.m1 || !t || !t.m2 || !t.m3 || !t.theta1 || !t.theta2) return null;
  return {
    m1: r.m1.value,
    m2: t.m2.value,
    m3: t.m3.value,
    theta1: t.theta1.value,
    theta2: t.theta2.value,
  };
}

export interface Expected {
  steps: Record<string, number>;
  Ls: number[];
  L: number;
  dL: number;
}

/** What every step should be, or null while a trial is incomplete. */
export function expectedSteps(
  r: Readings,
  trials = r.trials.length,
  method: ErrorMethod = CONFIG.errorMethod,
): Expected | null {
  const inputs = Array.from({ length: trials }, (_, i) => trialInputs(r, i));
  if (inputs.some((x) => x === null) || inputs.length === 0) return null;
  const xs = inputs as SteamReadings[];
  const first = computeSteamL(xs[0]!, STEAM_CONSTANTS);
  const Ls = xs.map((x) => computeSteamL(x, STEAM_CONSTANTS).L);
  const steps: Record<string, number> = { waterMass: first.waterMass, steamMass: first.steamMass };
  Ls.forEach((L, i) => (steps[`L${i + 1}`] = L));
  let L = first.L;
  let dL: number;
  if (trials >= 2 && method === 'meanDeviation') {
    const md = meanDeviation(Ls)!;
    L = md.mean;
    dL = md.meanDeviation;
    steps.meanL = L;
  } else dL = errorSheetSteamL(xs[0]!, first.L).dL;
  steps.dL = dL;
  return { steps, Ls, L, dL };
}

export function stepOk(step: string, entered: number | undefined, expected: number): boolean {
  if (entered === undefined) return false;
  const tol =
    step === 'waterMass' || step === 'steamMass'
      ? CONFIG.calcTolerance.mass
      : step === 'dL'
        ? CONFIG.calcTolerance.dL
        : CONFIG.calcTolerance.L;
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
