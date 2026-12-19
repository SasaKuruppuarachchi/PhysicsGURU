/**
 * Sheet 28 (NIE 2017 no. 27): specific latent heat of fusion of ice by the method of mixtures.
 * Content and scoring configuration. Every choice that waits for the teacher (docs/
 * OPEN_QUESTIONS.md) is one value here, so an answer is a one-line change.
 */
import { DEFAULT_WEIGHTS, type CategoryScores } from '../../sim/scoring';
import type { Category, MistakeTag } from '../../sim/mistakes';
import type { VivaQuestion } from '../../engine/viva';

export const EXP28_ID = 'exp28';
export const EXP28_VERSION = '0.1.0';

export const STAGE_IDS = [
  'setup',
  'room',
  'm1',
  'm2',
  'theta1',
  'ice',
  'm3',
  'calc',
  'viva',
  'results',
] as const;
export type StageId = (typeof STAGE_IDS)[number];

/** The stages done again in each trial (m₁ and the room temperature are taken once). */
export const TRIAL_FIRST: StageId = 'm2';
export const TRIAL_LAST: StageId = 'm3';

export type ErrorMethod = 'meanDeviation' | 'sheet';

export const CONFIG = {
  /** Q16: the sheet asks for four trials and their mean */
  trials: 4,
  /** after this many trials the student may stop and go on to the calculation (the later trials
   * repeat the same steps); null = always do all of them */
  offerSkipAfter: 2 as number | null,
  /** ΔL: the sheet's mean deviation over the trials, or its propagation formula (one trial) */
  errorMethod: 'meanDeviation' as ErrorMethod,
  /** θ₁ this far above room temperature (sheet 5 °C; NIE starts at room temperature: 0) */
  startAbove: 5,
  /** stop adding ice near this far below room temperature (sheet 5 °C) */
  endBelow: 5,
  /** practice mode: θ₁ / θ₂ within this of the target count as "about right", °C */
  targetTol: 1,
  /** fast-forward stops this far above the θ₁ target, °C */
  nearTarget: 1,
  /** water level as a share of the inner height (sheet: about two thirds) */
  fillShare: { ideal: 2 / 3, min: 0.55, max: 0.75 },
  /** stars per category; there is no graph in this experiment */
  categories: ['procedure', 'readings', 'calculation', 'viva'] as readonly Category[],
  weights: { ...DEFAULT_WEIGHTS, graph: 0, procedure: 0.3, readings: 0.25 } as CategoryScores,
  /** pour rate while holding, kg per real second */
  pourRate: 0.018,
  removeStep: 0.002,
  /** tap-to-stir duration, simulated s */
  stirTap: 5,
  /** a stroke of the stirrer every this many simulated seconds while stirring */
  strokeEvery: 1,
  /** lowering speed of a piece while the button is held, m per real second */
  lowerRate: 0.03,
  /** a piece starts this high above the water */
  lowerFrom: 0.06,
  /** real seconds for the tongs to move between places */
  moveTime: 0.6,
  /** θ₂ more than this above the lowest reading the thermometer showed → theta2_late, °C */
  lateTheta2: 0.25,
  /** ice left (kg) when θ₂ is read → theta2_early */
  earlyIce: 0.00005,
  procedurePenalty: {
    wrong_placement: 0.05,
    missing_supports: 0.1,
    lid_off: 0.1,
    wet_ice: 0.2,
    splash: 0.15,
    floating_ice: 0.1,
    ice_too_fast: 0.1,
    poor_stirring: 0.1,
    unbalanced_range: 0.15,
    dew_on_wall: 0.1,
  } as Partial<Record<MistakeTag, number>>,
  hintPenalty: 0.02,
  hintPenaltyMax: 0.1,
  /** calculation checker tolerances per step kind */
  calcTolerance: {
    mass: { abs: 0.006 },
    L: { rel: 0.01 },
    dL: { rel: 0.1, abs: 300 },
  },
  vivaCount: 5,
};

/** Calculation steps for the configured trials: the first trial's working, every L, the mean, ΔL. */
export function calcSteps(trials = CONFIG.trials, method = CONFIG.errorMethod): string[] {
  const Ls = Array.from({ length: trials }, (_, i) => `L${i + 1}`);
  if (trials < 2 || method === 'sheet') return ['waterMass', 'iceMass', ...Ls.slice(0, 1), 'dL'];
  return ['waterMass', 'iceMass', ...Ls, 'meanL', 'dL'];
}

/**
 * Viva questions from the sheet's notes (සටහන). Text in the locale bundle as viva.<id>.q / .o<n>
 * / .why; `correct` is the index of the right option.
 */
export const VIVA: readonly VivaQuestion[] = [
  { id: 'gently', options: 4, correct: 2 },
  { id: 'blot', options: 4, correct: 0 },
  { id: 'push', options: 4, correct: 1 },
  { id: 'range', options: 4, correct: 3 },
  { id: 'lid', options: 4, correct: 0 },
  { id: 'dew', options: 4, correct: 2 },
  { id: 'small', options: 4, correct: 1 },
  { id: 'stir', options: 4, correct: 3 },
];

/** Maths shown in the notebook (symbols only, not translated). */
export const FORMULA = {
  main: 'm₁·Sc·(θ₁ − θ₂) + (m₂ − m₁)·Sw·(θ₁ − θ₂) = (m₃ − m₂)·L + (m₃ − m₂)·Sw·θ₂',
  solved: 'L = [m₁·Sc + (m₂ − m₁)·Sw]·(θ₁ − θ₂)/(m₃ − m₂) − Sw·θ₂',
  constants: 'Sw = 4200 J kg⁻¹ K⁻¹ · Sc = 385 J kg⁻¹ K⁻¹',
  meanDeviation: ['L̄ = (L₁ + L₂ + … + Lₙ)/n', 'ΔLᵢ = |L̄ − Lᵢ|,  ΔL = (ΔL₁ + … + ΔLₙ)/n'],
  sheet: [
    'ΔL/L = Δm/m₁ + 4Δθ/(θ₁ − θ₂) + 2Δm/(m₂ − m₁) + 4Δm/(m₃ − m₂) + Δθ/θ₂',
    'Δm = 0.01 g · Δθ = 0.1 °C',
  ],
};

/** Steps in which seeing inside helps (eye button): the pieces in the water, under the gauze. */
export const CUT_STAGES: readonly StageId[] = ['ice'];
