/**
 * Sheets 21(i) and 21(ii) on one spectrometer. (i): adjust the spectrometer (eyepiece, telescope
 * for parallel light, collimator and slit), level the prism table, and find the prism angle A
 * from the reflections off both faces read on both verniers: A = (θ′ + θ″)/4, with 360° added
 * when a vernier passes zero. (ii): adjust it again, find the refracted image, turn the table to
 * minimum deviation, read there and at the direct image: d_m = (d₁ + d₂)/2 and
 * n = sin((A + d_m)/2) / sin(A/2), with A given (measured in 21(i)).
 *
 * One folder serves both; `variant()` says which sheet is open. Content and scoring
 * configuration; every choice that waits for the teacher (docs/OPEN_QUESTIONS.md Q21) is one
 * value here.
 */
import { DEFAULT_WEIGHTS, type CategoryScores } from '../../sim/scoring';
import type { Category, MistakeTag } from '../../sim/mistakes';
import type { VivaQuestion } from '../../engine/viva';

export type Variant = 'i' | 'ii';
export const EXP21_IDS = { i: 'exp21i', ii: 'exp21ii' } as const;
export type Exp21Id = (typeof EXP21_IDS)[Variant];
export const EXP21_VERSION = '0.1.0';

export const STAGE_IDS_I = [
  'setup',
  'count',
  'eyepiece',
  'telescope',
  'collimator',
  'level',
  'readQ',
  'readP',
  'calc',
  'viva',
  'results',
] as const;
export const STAGE_IDS_II = [
  'setup',
  'eyepiece',
  'telescope',
  'collimator',
  'mindev',
  'readQ',
  'readP',
  'calc',
  'viva',
  'results',
] as const;
export type StageId = (typeof STAGE_IDS_I)[number] | (typeof STAGE_IDS_II)[number];

let current: Variant = 'i';
/** Which sheet is open (set by the entry point before the first attempt). */
export function setVariant(v: Variant): void {
  current = v;
}
export function variant(): Variant {
  return current;
}
export function stageIds(v: Variant = current): readonly StageId[] {
  return v === 'i' ? STAGE_IDS_I : STAGE_IDS_II;
}

/** The telescope positions read: Q and P (21(i): the two reflections; 21(ii): minimum
 * deviation and the direct image). */
export type Position = 'Q' | 'P';
export type VernierId = 1 | 2;

export const CONFIG = {
  /** a vernier reading within this of what it shows counts as right, arc-minutes */
  readTolMin: 1,
  /** practice: the telescope must be this close to the image before a reading, arc-minutes */
  crosswireTolMin: 1,
  /** the count stage: what each answer must be */
  count: { mainDiv: 0.5, divs: 30, span: 29, lc: 1 },
  /** calc: angles within this of the student's own numbers, arc-minutes; n within this */
  calcTolMin: 0.6,
  nTol: 0.0015,
  categories: ['procedure', 'readings', 'calculation', 'viva'] as readonly Category[],
  weights: {
    ...DEFAULT_WEIGHTS,
    procedure: 0.3,
    readings: 0.3,
    graph: 0,
    calculation: 0.25,
    viva: 0.15,
  } as CategoryScores,
  procedurePenalty: {
    crosswires_blurred: 0.1,
    telescope_unfocused: 0.15,
    not_parallel: 0.15,
    slit_wide: 0.05,
    table_not_level: 0.15,
    crosswire_off: 0.1,
    not_min_deviation: 0.15,
  } as Partial<Record<MistakeTag, number>>,
  hintPenalty: 0.02,
  hintPenaltyMax: 0.1,
  vivaCount: 5,
};

/** 21(i): θ′ (V₁ from P to Q), θ″ (V₂), 2A, A. 21(ii): d₁, d₂, d_m, n. */
export const CALC_STEPS = { i: ['t1', 't2', 'twoA', 'A'], ii: ['d1', 'd2', 'dm', 'n'] } as const;
export type CalcStep = (typeof CALC_STEPS)[Variant][number];
export const COUNT_STEPS = ['mainDiv', 'divs', 'span', 'lc'] as const;
export type CountStep = (typeof COUNT_STEPS)[number];

/** Viva questions from the sheets' notes (correct: index in the unshuffled options). */
export const VIVA_I: readonly VivaQuestion[] = [
  { id: 'lc', options: 4, correct: 1 },
  { id: 'distant', options: 4, correct: 2 },
  { id: 'collimator', options: 4, correct: 0 },
  { id: 'twoVerniers', options: 4, correct: 3 },
  { id: 'level', options: 4, correct: 1 },
  { id: 'twoA', options: 4, correct: 2 },
  { id: 'crossing', options: 4, correct: 0 },
  { id: 'narrow', options: 4, correct: 3 },
];
export const VIVA_II: readonly VivaQuestion[] = [
  { id: 'whyMin', options: 4, correct: 2 },
  { id: 'twoVerniers', options: 4, correct: 3 },
  { id: 'turnBack', options: 4, correct: 1 },
  { id: 'clamp', options: 4, correct: 0 },
  { id: 'sodium', options: 4, correct: 2 },
  { id: 'crossing', options: 4, correct: 0 },
  { id: 'symmetric', options: 4, correct: 3 },
  { id: 'nFormula', options: 4, correct: 1 },
];

/** Maths shown in the notebook (symbols only, not translated). */
export const FORMULA = {
  lc: 'L.C. = 0.5° − (29 × 0.5°)/30 = 1′',
  turned: 'θ′ = θ₁ − θ₃  (+ 360°)',
  turned2: 'θ″ = θ₂ − θ₄  (+ 360°)',
  twoA: '2A = (θ′ + θ″)/2',
  A: 'A = 2A/2 = (θ′ + θ″)/4',
  d1: 'd₁ = θ₁ − θ₃  (+ 360°)',
  d2: 'd₂ = θ₂ − θ₄  (+ 360°)',
  dm: 'd_m = (d₁ + d₂)/2',
  n: 'n = sin((A + d_m)/2) / sin(A/2)',
};
