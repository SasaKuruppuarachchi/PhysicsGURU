/**
 * Sheet 29: specific latent heat of vaporisation of water by the method of mixtures.
 * Content and scoring configuration. Every choice that waits for the teacher (docs/
 * OPEN_QUESTIONS.md) is one value here, so an answer is a one-line change.
 */
import { DEFAULT_WEIGHTS, type CategoryScores } from '../../sim/scoring';
import type { Category, MistakeTag } from '../../sim/mistakes';
import type { VivaQuestion } from '../../engine/viva';

export const EXP29_ID = 'exp29';
export const EXP29_VERSION = '0.1.0';

export const STAGE_IDS = [
  'setup',
  'room',
  'm1',
  'm2',
  'cool',
  'theta1',
  'steam',
  'theta2',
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
  /** the sheet: about four trials, very close, and their mean (important note 7) */
  trials: 4,
  /** after this many trials the student may stop and go on to the calculation */
  offerSkipAfter: 2 as number | null,
  errorMethod: 'meanDeviation' as ErrorMethod,
  /** θ₁ about this far below room temperature (sheet step 4: 5 °C) */
  startBelow: 5,
  /** stop the steam about as far above (important note 2) */
  endAbove: 5,
  /** practice: θ₁ / θ₂ within this of the target count as "about right", °C */
  targetTol: 1,
  /** fast-forward stops this far above the θ₁ target while cooling, °C */
  nearTarget: 1.2,
  /** the thermometer this close below the θ₂ target: "raise the jet now", °C */
  stopAhead: 0.4,
  /** water below the rim, m (sheet step 3: 1 cm – 1.5 cm) */
  fillGap: { ideal: 0.0125, min: 0.01, max: 0.015 },
  categories: ['procedure', 'readings', 'calculation', 'viva'] as readonly Category[],
  weights: { ...DEFAULT_WEIGHTS, graph: 0, procedure: 0.3, readings: 0.25 } as CategoryScores,
  /** pour rate while holding, kg per real second */
  pourRate: 0.012,
  removeStep: 0.002,
  /** tap-to-stir duration, simulated s */
  stirTap: 5,
  /** a stroke of the stirrer every this many simulated seconds while stirring */
  strokeEvery: 1,
  /** jet moves per tap, m (fine and coarse) */
  jetStep: { fine: 0.001, coarse: 0.005 },
  /** speeds offered while waiting (the steam itself runs at ×1: wiping and stirring are by hand) */
  speeds: [1, 5, 10, 30] as const,
  /** θ₂ read this far below the thermometer's highest → theta2_late; still this far below the
   * highest to come → theta2_early, °C */
  lateTheta2: 0.25,
  earlyTheta2: 0.15,
  procedurePenalty: {
    wrong_placement: 0.05,
    missing_supports: 0.1,
    missing_screen: 0.1,
    wet_steam: 0.2,
    jet_drops: 0.2,
    splash: 0.15,
    boil_over: 0.15,
    poor_stirring: 0.1,
    unbalanced_range: 0.15,
    dew_on_wall: 0.1,
    overfill: 0.1,
  } as Partial<Record<MistakeTag, number>>,
  hintPenalty: 0.02,
  hintPenaltyMax: 0.1,
  calcTolerance: {
    mass: { abs: 0.006 },
    L: { rel: 0.01 },
    dL: { rel: 0.1, abs: 3000 },
  },
  vivaCount: 5,
};

/** Calculation steps: the first trial's masses, every L, the mean, ΔL. */
export function calcSteps(trials = CONFIG.trials, method = CONFIG.errorMethod): string[] {
  const Ls = Array.from({ length: trials }, (_, i) => `L${i + 1}`);
  if (trials < 2 || method === 'sheet') return ['waterMass', 'steamMass', ...Ls.slice(0, 1), 'dL'];
  return ['waterMass', 'steamMass', ...Ls, 'meanL', 'dL'];
}

/** Viva questions from the sheet's notes (සටහන, වැදගත්). Text in viva.<id>.q / .o<n> / .why. */
export const VIVA: readonly VivaQuestion[] = [
  { id: 'trap', options: 4, correct: 1 },
  { id: 'wipe', options: 4, correct: 3 },
  { id: 'range', options: 4, correct: 0 },
  { id: 'steady', options: 4, correct: 2 },
  { id: 'tube', options: 4, correct: 1 },
  { id: 'gentle', options: 4, correct: 0 },
  { id: 'mass', options: 4, correct: 3 },
  { id: 'stir', options: 4, correct: 2 },
];

/** Maths shown in the notebook (symbols only, not translated). */
export const FORMULA = {
  main: '(m₃ − m₂)·L + (m₃ − m₂)·Sw·(100 − θ₂) = [m₁·Sc + (m₂ − m₁)·Sw]·(θ₂ − θ₁)',
  solved: 'L = [m₁·Sc + (m₂ − m₁)·Sw]·(θ₂ − θ₁)/(m₃ − m₂) − Sw·(100 − θ₂)',
  constants: 'Sw = 4200 J kg⁻¹ K⁻¹ · Sc = 385 J kg⁻¹ K⁻¹ · steam 100 °C',
  meanDeviation: ['L̄ = (L₁ + L₂ + … + Lₙ)/n', 'ΔLᵢ = |L̄ − Lᵢ|,  ΔL = (ΔL₁ + … + ΔLₙ)/n'],
  sheet: [
    'ΔL/L = Δm/m₁ + 2Δθ/(θ₂ − θ₁) + 2Δm/(m₂ − m₁) + 4Δm/(m₃ − m₂) + Δθ/(100 − θ₂)',
    'Δm = 0.01 g · Δθ = 0.1 °C',
  ],
};
