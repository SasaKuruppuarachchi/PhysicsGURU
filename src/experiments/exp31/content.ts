/**
 * Sheet 31: thermal conductivity of a metal by Searle's method.
 * Content and scoring configuration. Every choice that waits for the teacher (docs/
 * OPEN_QUESTIONS.md) is one value here, so an answer is a one-line change.
 */
import { DEFAULT_WEIGHTS, type CategoryScores } from '../../sim/scoring';
import type { Category, MistakeTag } from '../../sim/mistakes';
import type { VivaQuestion } from '../../engine/viva';

export const EXP31_ID = 'exp31';
export const EXP31_VERSION = '0.1.0';

export const STAGE_IDS = [
  'setup',
  'D',
  'd',
  'm1',
  'steam',
  'steady',
  'read',
  'collect',
  'm2',
  'calc',
  'viva',
  'results',
] as const;
export type StageId = (typeof STAGE_IDS)[number];

/** The stages done again on each occasion (a new head of the constant-level tank). */
export const TRIAL_FIRST: StageId = 'steady';
export const TRIAL_LAST: StageId = 'm2';

export type ErrorMethod = 'meanDeviation' | 'sheet';

export const CONFIG = {
  /** the sheet: four occasions, k₁ … k₄ close together, and their mean */
  trials: 4,
  /** after this many the student may stop and go on to the calculation */
  offerSkipAfter: 2 as number | null,
  errorMethod: 'meanDeviation' as ErrorMethod,
  /** the head suggested for each occasion, m (sheet note 6: 2 cm – 3 cm) */
  heads: [0.02, 0.025, 0.03, 0.0225] as readonly number[],
  /** the four places along the rod where D is measured, share of the rod's length */
  diameterAt: [0.15, 0.4, 0.65, 0.9] as readonly number[],
  /** collect for about this long, s (sheet note 4: a longer time, a smaller error) */
  collectS: 120,
  /** practice: stopping this far short of / past it asks first, s */
  collectTol: 20,
  categories: ['procedure', 'readings', 'calculation', 'viva'] as readonly Category[],
  weights: { ...DEFAULT_WEIGHTS, graph: 0, procedure: 0.3, readings: 0.25 } as CategoryScores,
  /** speeds while waiting for the steady state */
  speeds: [1, 10, 30, 60] as const,
  procedurePenalty: {
    wrong_placement: 0.05,
    no_mercury: 0.2,
    not_steady: 0.2,
    level_falling: 0.15,
    head_out_of_range: 0.1,
    d_metre_rule: 0.05,
    boil_over: 0.1,
  } as Partial<Record<MistakeTag, number>>,
  hintPenalty: 0.02,
  hintPenaltyMax: 0.1,
  calcTolerance: {
    D: { abs: 0.01 },
    area: { rel: 0.005 },
    flow: { rel: 0.005 },
    k: { rel: 0.01 },
    dk: { rel: 0.1, abs: 1 },
  },
  vivaCount: 5,
};

/** Calculation steps: mean D, the area, the first flow, every k, the mean, Δk. */
export function calcSteps(trials = CONFIG.trials, method = CONFIG.errorMethod): string[] {
  const ks = Array.from({ length: trials }, (_, i) => `k${i + 1}`);
  if (trials < 2 || method === 'sheet') return ['D', 'area', 'flow', ...ks.slice(0, 1), 'dk'];
  return ['D', 'area', 'flow', ...ks, 'meanK', 'dk'];
}

/** Viva questions from the sheet's notes (සටහන). Text in viva.<id>.q / .o<n> / .why. */
export const VIVA: readonly VivaQuestion[] = [
  { id: 'mercury', options: 4, correct: 2 },
  { id: 'steady', options: 4, correct: 0 },
  { id: 'lagging', options: 4, correct: 3 },
  { id: 'thick', options: 4, correct: 1 },
  { id: 'vernier', options: 4, correct: 2 },
  { id: 'level', options: 4, correct: 0 },
  { id: 'diameters', options: 4, correct: 3 },
  { id: 'time', options: 4, correct: 1 },
];

/** Maths shown in the notebook (symbols only, not translated). */
export const FORMULA = {
  main: 'k·A·(θ₁ − θ₂)/d = (m/t)·Sw·(θ₃ − θ₄)',
  solved: 'k = ((m₂ − m₁)/t)·Sw·((θ₃ − θ₄)/(θ₁ − θ₂))·4d/(πD²)',
  constants: 'Sw = 4200 J kg⁻¹ K⁻¹ · A = π(D/2)² · D = (D₁ + D₂ + D₃ + D₄)/4',
  meanDeviation: ['k̄ = (k₁ + k₂ + … + kₙ)/n', 'Δkᵢ = |k̄ − kᵢ|,  Δk = (Δk₁ + … + Δkₙ)/n'],
  sheet: [
    'Δk/k = 2Δm/(m₂ − m₁) + Δt/t + 2Δθ/(θ₃ − θ₄) + 2Δθ/(θ₁ − θ₂) + Δd/d + 2ΔD/D',
    'Δm = 0.01 g · Δt = 0.25 s · Δθ = 0.5 °C · ΔD = 0.05 mm · Δd = 1 mm',
  ],
};
