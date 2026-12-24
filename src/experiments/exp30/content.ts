/**
 * Sheet 30 (NIE 2017 no. 29): the dew point of the air and its relative humidity, with a
 * polished calorimeter. Content and scoring configuration. Every choice that waits for the
 * teacher (docs/OPEN_QUESTIONS.md Q21) is one value here.
 */
import { DEFAULT_WEIGHTS, type CategoryScores } from '../../sim/scoring';
import type { Category, MistakeTag } from '../../sim/mistakes';
import type { VivaQuestion } from '../../engine/viva';
import type { RhPairing } from '../../sim/dewCalc';

export const EXP30_ID = 'exp30';
export const EXP30_VERSION = '0.1.0';

export const STAGE_IDS = [
  'setup',
  'room1',
  'water',
  'cool',
  'warm',
  'room2',
  'calc',
  'viva',
  'results',
] as const;
export type StageId = (typeof STAGE_IDS)[number];

/** The stages done again in each trial: cool until the film appears, warm until it clears. */
export const TRIAL_FIRST: StageId = 'cool';
export const TRIAL_LAST: StageId = 'warm';

export const CONFIG = {
  /** the sheet's note: four trials and their mean are better (Q21) */
  trials: 4,
  /** after this many trials the student may go on to the calculation; null = always all */
  offerSkipAfter: 1 as number | null,
  /** pairing of the bounds for R_H1 and R_H2: the sheet's, or the extreme one (Q21) */
  pairing: 'sheet' as RhPairing,
  /** the fan is running when the student comes in (the sheet: no fans) */
  fanOnAtStart: true,
  /** water level as a share of the height (sheet: about two thirds) */
  fillShare: { ideal: 2 / 3, min: 0.55, max: 0.75 },
  categories: ['procedure', 'readings', 'calculation', 'viva'] as readonly Category[],
  weights: { ...DEFAULT_WEIGHTS, graph: 0, procedure: 0.3, readings: 0.3 } as CategoryScores,
  pourRate: 0.018,
  removeStep: 0.002,
  stirTap: 5,
  strokeEvery: 1,
  /** real seconds for the tongs to carry a piece to the water */
  moveTime: 0.7,
  /** while looking closely without the glass sheet, a breath reaches the wall this often, s (real) */
  breathEvery: 4,
  /** T₁/T₂ read within this of the true clear/appear temperature counts as caught well, °C */
  catchTol: 0.5,
  procedurePenalty: {
    wrong_placement: 0.05,
    fan_on: 0.15,
    no_reference: 0.1,
    ice_too_fast: 0.1,
    poor_stirring: 0.1,
    breath_fog: 0.1,
  } as Partial<Record<MistakeTag, number>>,
  hintPenalty: 0.02,
  hintPenaltyMax: 0.1,
  calcTolerance: {
    temp: { abs: 0.051 },
    pressure: { abs: 0.0015 },
    rh: { abs: 0.15 },
  },
  vivaCount: 5,
};

/** The calculation, as on the sheet. */
export const CALC_STEPS = [
  'T',
  'theta',
  'dT',
  'dTheta',
  'Pd',
  'Ps',
  'RH',
  'PdHi',
  'PsHi',
  'RH1',
  'PdLo',
  'PsLo',
  'RH2',
  'dRH',
] as const;
export type CalcStep = (typeof CALC_STEPS)[number];

/** Steps filled from the vapour-pressure table (tap a cell). */
export const LOOKUP_STEPS: readonly CalcStep[] = ['Pd', 'Ps', 'PdHi', 'PsHi', 'PdLo', 'PsLo'];

export function stepKind(s: CalcStep): 'temp' | 'pressure' | 'rh' {
  if ((LOOKUP_STEPS as readonly string[]).includes(s)) return 'pressure';
  return s.startsWith('RH') || s === 'dRH' ? 'rh' : 'temp';
}

/** Viva questions from the sheet's notes and the handbook's discussion. */
export const VIVA: readonly VivaQuestion[] = [
  { id: 'polished', options: 4, correct: 1 },
  { id: 'reference', options: 4, correct: 0 },
  { id: 'small', options: 4, correct: 2 },
  { id: 'mean', options: 4, correct: 3 },
  { id: 'breath', options: 4, correct: 1 },
  { id: 'fan', options: 4, correct: 0 },
  { id: 'stir', options: 4, correct: 2 },
  { id: 'pd', options: 4, correct: 3 },
];

/** Maths shown in the notebook (symbols only, not translated). */
export const FORMULA = {
  T: 'T = (T₁ + T₂)/2',
  theta: 'θ = (θ₁ + θ₂)/2',
  rh: 'R_H = P_d/P_s × 100 %',
  error: [
    'ΔT = (ΔT₁/T₁ + ΔT₂/T₂)·T  (ΔT₁ = ΔT₂ = 0.5 °C)',
    'Δθ = (Δθ₁/θ₁ + Δθ₂/θ₂)·θ  (Δθ₁ = Δθ₂ = 0.5 °C)',
    'R_H1: P(T + ΔT)/P(θ + Δθ)  ·  R_H2: P(T − ΔT)/P(θ − Δθ)',
    'ΔR_H = (|R_H − R_H1| + |R_H − R_H2|)/2',
  ],
};
