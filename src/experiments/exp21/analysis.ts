/**
 * Checks of the student's calculation, followed through (each step against the student's own
 * readings and earlier steps). Angles are in arc-minutes. 21(i): θ′ = V₁ from P to Q (360° added
 * when it passes zero), θ″ the same on V₂, 2A = (θ′ + θ″)/2, A = 2A/2. 21(ii): d₁, d₂ the same
 * from the direct image to minimum deviation, d_m = (d₁ + d₂)/2, n = sin((A + d_m)/2)/sin(A/2).
 */
import { refractiveIndex, turnedMin } from '../../sim/spectroCalc';
import { CALC_STEPS, CONFIG, variant, type CalcStep } from './content';
import { useGame } from './game';

const near = (v: number | undefined, want: number, tol: number) =>
  v !== undefined && Number.isFinite(v) && Math.abs(v - want) <= tol + 1e-9;

/** The two turns from the readings: V₁ and V₂ from P up to Q, minutes (null: not all read). */
export function turns(g = useGame.getState()): [number, number] | null {
  const { Q, P } = g.readings;
  if (!Q.v1 || !Q.v2 || !P.v1 || !P.v2) return null;
  return [turnedMin(P.v1.value, Q.v1.value), turnedMin(P.v2.value, Q.v2.value)];
}

export function steps(): readonly CalcStep[] {
  return CALC_STEPS[variant()];
}

/** Expected value of each step from the readings and the student's own earlier steps. */
export function expectedCalc(g = useGame.getState()): Record<string, number> | null {
  const t = turns(g);
  if (!t) return null;
  const e = g.calc.entered;
  const own = (k: string, fallback: number) => e[k] ?? fallback;
  if (variant() === 'i') {
    const twoA = (own('t1', t[0]) + own('t2', t[1])) / 2;
    return { t1: t[0], t2: t[1], twoA, A: own('twoA', twoA) / 2 };
  }
  const dm = (own('d1', t[0]) + own('d2', t[1])) / 2;
  const A = g.procedure.givenA ?? 60 * 60;
  return { d1: t[0], d2: t[1], dm, n: refractiveIndex(A, own('dm', dm)) };
}

export function checkCalc(entered: Record<string, number>, exp: Record<string, number>) {
  const ok: Record<string, boolean> = {};
  let firstWrong = -1;
  let correct = 0;
  steps().forEach((s, i) => {
    const tol = s === 'n' ? CONFIG.nTol : CONFIG.calcTolMin;
    ok[s] = near(entered[s], exp[s]!, tol);
    if (ok[s]) correct++;
    else if (firstWrong < 0) firstWrong = i;
  });
  return { ok, firstWrong, correct };
}

/** The result from the student's own readings: A (minutes) or n. */
export function resultOf(g = useGame.getState()): number | null {
  const t = turns(g);
  if (!t) return null;
  if (variant() === 'i') return (t[0] + t[1]) / 4;
  return refractiveIndex(g.procedure.givenA ?? 3600, (t[0] + t[1]) / 2);
}
