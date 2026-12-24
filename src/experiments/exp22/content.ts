/**
 * Sheets 22(i) and 22(ii): the focal length of a convex and of a concave lens by no parallax, on
 * an optical bench. Sign convention of the sheets: distances are positive towards the object, so
 * u > 0, a real image has v < 0, and 1/v = 1/u + 1/f. A graph of 1/v against 1/u has gradient 1
 * and intercept C = 1/f: f = 1/C, Δf = f·ΔC/C.
 *
 * (i) convex: a rough f from a distant window, six real images (search pin), then virtual images
 * with the object inside f (plane mirror and pin B: v = y − x). (ii) concave: virtual images only,
 * by the mirror method. One folder serves both; `variant()` says which sheet is open. Content
 * and scoring configuration; every choice that waits for the teacher (docs/OPEN_QUESTIONS.md Q27)
 * is one value here.
 */
import { DEFAULT_WEIGHTS, type CategoryScores } from '../../sim/scoring';
import type { Category, MistakeTag } from '../../sim/mistakes';
import type { VivaQuestion } from '../../engine/viva';
import type { LensKind } from '../../sim/lensBench';

export type Variant = 'i' | 'ii';
export const EXP22_IDS = { i: 'exp22i', ii: 'exp22ii' } as const;
export type Exp22Id = (typeof EXP22_IDS)[Variant];
export const EXP22_VERSION = '0.1.0';

export const STAGE_IDS_I = [
  'setup',
  'rough',
  'real',
  'virtual',
  'table',
  'graph',
  'calc',
  'viva',
  'results',
] as const;
export const STAGE_IDS_II = [
  'setup',
  'virtual',
  'table',
  'graph',
  'calc',
  'viva',
  'results',
] as const;
export type StageId = (typeof STAGE_IDS_I)[number];

let current: Variant = 'i';
/** Which sheet is open (set by the entry point before the first attempt). */
export function setVariant(v: Variant): void {
  current = v;
}
export function variant(): Variant {
  return current;
}
export function kindOf(v: Variant = current): LensKind {
  return v === 'i' ? 'convex' : 'concave';
}
export function stageIds(v: Variant = current): readonly StageId[] {
  return v === 'i' ? STAGE_IDS_I : STAGE_IDS_II;
}

/** The lens holder stands at the middle of the rule (sheet: "in the middle of the line"), cm. */
export const LENS_AT = 50;
/** Where the backing screen stands, cm. */
export const SCREEN_AT = 99;

/** (i) real images: u as a multiple of the rough |f| (every image then lands on the rule). */
export const REAL_U = [1.6, 1.8, 2.0, 2.3, 2.6, 2.9] as const;
/** (i) virtual images: u as a multiple of |f| (inside f; see also trials.ts: B on the rule). */
export const VIRTUAL_U_I = [0.55, 0.65] as const;
/** (ii) virtual images of the concave lens: u, cm. */
export const VIRTUAL_U_II = [15, 20, 25, 30, 35, 40] as const;
/** A mirror distance x that works for every suggested u, cm. */
export const MIRROR_X = 8;

export const CONFIG = {
  realReadings: REAL_U.length as number,
  virtualReadings: { i: VIRTUAL_U_I.length, ii: VIRTUAL_U_II.length } as Record<Variant, number>,
  /** after this many readings of the main kind the student may stop (a line needs few) */
  offerStopAfter: 4 as number | null,
  /** a distance read to the rule's 1 mm */
  readTol: 0.1,
  /** the rough f: the card within this of the sharp image, cm */
  sharpWithin: 0.6,
  /** practice: tips further apart than this along the rule must be matched again, cm */
  redoFromCm: 0.5,
  /** 1/u and 1/v in the table: within this fraction */
  tableTol: 0.005,
  graph: { fullWithin: 0.04, noneFrom: 0.15, warnFrom: 0.08 },
  categories: ['procedure', 'readings', 'graph', 'calculation', 'viva'] as readonly Category[],
  weights: { ...DEFAULT_WEIGHTS, procedure: 0.2, readings: 0.3, graph: 0.2 } as CategoryScores,
  procedurePenalty: {
    wrong_placement: 0.05,
    eye_too_close: 0.15,
  } as Partial<Record<MistakeTag, number>>,
  hintPenalty: 0.02,
  hintPenaltyMax: 0.1,
  calcTolerance: { rel: 0.01, errRel: 0.1 },
  vivaCount: 5,
};

/** One column worked by hand in the table: 1/u and 1/v (10⁻² cm⁻¹, with the sign). */
export const TABLE_STEPS = ['invU', 'invV'] as const;
export type TableStep = (typeof TABLE_STEPS)[number];

/** From the student's line: G (about 1), C, f = 1/C, Δf. */
export const CALC_STEPS = ['G', 'C', 'f', 'df'] as const;
export type CalcStep = (typeof CALC_STEPS)[number];

/** 1/u and 1/v are plotted in units of 10⁻² cm⁻¹ so the numbers are easy to read. */
export const Y_SCALE = 100;

/** Viva questions from the sheet's notes (correct: index in the unshuffled options). */
export const VIVA: readonly VivaQuestion[] = [
  { id: 'parallax', options: 4, correct: 2 },
  { id: 'screen', options: 4, correct: 0 },
  { id: 'sign', options: 4, correct: 1 },
  { id: 'gradient', options: 4, correct: 3 },
  { id: 'mirror', options: 4, correct: 1 },
  { id: 'near', options: 4, correct: 0 },
  { id: 'rough', options: 4, correct: 2 },
  { id: 'lamp', options: 4, correct: 3 },
];

/** Maths shown in the notebook (symbols only, not translated). */
export const FORMULA = {
  lens: '1/f = 1/v − 1/u',
  line: '1/v = 1/u + 1/f   →   y = G x + C',
  f: 'f = 1/C',
  df: 'Δf = |f|·ΔC/|C|',
  virtual: 'v = y − x',
  dx: 'Δu = Δv = Δx = Δy = 1 mm',
};
