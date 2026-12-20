/**
 * Sheet 27: specific heat capacity of a liquid by the method of cooling. Content and scoring
 * configuration. Every choice that waits for the teacher (docs/OPEN_QUESTIONS.md Q28) is one
 * value here, so an answer is a one-line change.
 */
import { DEFAULT_WEIGHTS, type CategoryScores } from '../../sim/scoring';
import type { Category, MistakeTag } from '../../sim/mistakes';
import type { VivaQuestion } from '../../engine/viva';

export const EXP27_ID = 'exp27';
export const EXP27_VERSION = '0.1.0';

export const STAGE_IDS = [
  'setup',
  'm',
  'room1',
  'water',
  'm1',
  'liquid',
  'm2',
  'room2',
  'graph',
  'calc',
  'viva',
  'results',
] as const;
export type StageId = (typeof STAGE_IDS)[number];

export type RunKind = 'water' | 'liquid';
export const RUN_KINDS: readonly RunKind[] = ['water', 'liquid'];

export const CONFIG = {
  /** readings the student takes by hand in each run before the lab partner may take over */
  handReadings: 6,
  /** stop at this temperature [sheet: 35 °C] */
  stopAt: 35,
  /** every half minute [sheet] */
  readEveryS: 30,
  /** the tangents' temperatures θ′ [estimated: four spread over the range, Q28] */
  thetas: [65, 58, 51, 44] as readonly number[],
  /** θ₁ = θ′ + h and θ₂ = θ′ − h [estimated, Q28] */
  halfRange: 3,
  /** the fill: within this of the mark counts as "at the mark", share of the height */
  fillTol: 0.03,
  /** pour rate while the button is held, share of the height per real second */
  pourRate: 0.12,
  /** within this share below the mark the pour slows to slowShare of pourRate: the ±fillTol
      window then lasts about 1.4 s, long enough to let go on a phone */
  slowWithin: 0.1,
  slowShare: 0.35,
  /** stopping above this many °C over θ′ max is too late to draw the first tangent */
  startAbove: 4,
  /** the default fan speed the student is told to use (1–3) */
  fanSpeed: 2,
  /** a reading within one division (0.2 °C) of an eye-level reading is right */
  readTol: 0.2,
  /** graph: a gradient within this share of the curve's is full marks, from noneFrom none */
  graph: { fullWithin: 0.05, noneFrom: 0.3, offFrom: 0.12 },
  categories: ['procedure', 'readings', 'graph', 'calculation', 'viva'] as readonly Category[],
  weights: {
    ...DEFAULT_WEIGHTS,
    procedure: 0.25,
    readings: 0.2,
    graph: 0.2,
    calculation: 0.2,
    viva: 0.15,
  } as CategoryScores,
  procedurePenalty: {
    wrong_placement: 0.05,
    lid_off: 0.15,
    poor_stirring: 0.1,
    unequal_volume: 0.15,
    fan_changed: 0.2,
    fan_off: 0.1,
    late_stopwatch: 0.1,
  } as Partial<Record<MistakeTag, number>>,
  hintPenalty: 0.02,
  hintPenaltyMax: 0.1,
  calcTolerance: {
    mass: { abs: 0.006 },
    ratio: { rel: 0.01 },
    S: { rel: 0.01 },
    dS: { rel: 0.15, abs: 6 },
  },
  vivaCount: 5,
};

/** The calculation: the first temperature's working, then the mean and its error. */
export const CALC_STEPS = ['mw', 'ml', 'ratio', 's1', 'mean', 'dS'] as const;
export type CalcStep = (typeof CALC_STEPS)[number];

/**
 * Viva questions from the sheet's notes (සටහන). Text in the locale bundle as viva.<id>.q / .o<n>
 * / .why; `correct` is the index of the right option.
 */
export const VIVA: readonly VivaQuestion[] = [
  { id: 'volume', options: 4, correct: 1 },
  { id: 'range', options: 4, correct: 3 },
  { id: 'polish', options: 4, correct: 0 },
  { id: 'room', options: 4, correct: 2 },
  { id: 'stir', options: 4, correct: 1 },
  { id: 'fan', options: 4, correct: 0 },
  { id: 'upward', options: 4, correct: 3 },
  { id: 'react', options: 4, correct: 2 },
  { id: 'sameTemp', options: 4, correct: 0 },
];

/** Maths shown in the notebook (symbols only, not translated). */
export const FORMULA = {
  rate: '(dQ/dt)_w = (dQ/dt)_l',
  main: '[m·s_c + (m₁ − m)·s_w]·(dθ/dt)_w = [m·s_c + (m₂ − m)·s_l]·(dθ/dt)_l',
  tangent: 'tan β = (θ₁ − θ₂)/t',
  solved: 's_l = {[m·s_c + (m₁ − m)·s_w]·t_l/t_w − m·s_c}/(m₂ − m)',
  constants: 's_w = 4200 J kg⁻¹ K⁻¹ · s_c = 385 J kg⁻¹ K⁻¹',
  mean: 's̄_l = (s₁ + s₂ + s₃ + s₄)/4',
  error: 'Δs_l = (|s̄ − s₁| + |s̄ − s₂| + |s̄ − s₃| + |s̄ − s₄|)/4',
  room: 'θ_R = (θ′ + θ″)/2',
};

export const S_WATER = 4200;
export const S_CALORIMETER = 385;
