/**
 * Sheet 32: the internal resistance r and emf E of a dry cell. Six pairs (V across the rheostat,
 * I) stepping the current by about 25 mA, the graph of I against V, r = 1/G − R₁ and E = C/G.
 * Content and scoring configuration; every choice that waits for the teacher
 * (docs/OPEN_QUESTIONS.md Q23) is one value here.
 */
import { DEFAULT_WEIGHTS, type CategoryScores } from '../../sim/scoring';
import type { Category, MistakeTag } from '../../sim/mistakes';
import type { VivaQuestion } from '../../engine/viva';

export const EXP32_ID = 'exp32';
export const EXP32_VERSION = '0.1.0';

export const STAGE_IDS = ['setup', 'wire', 'read', 'graph', 'calc', 'viva', 'results'] as const;
export type StageId = (typeof STAGE_IDS)[number];

/** The stage done again for every point. */
export const TRIAL_FIRST: StageId = 'read';
export const TRIAL_LAST: StageId = 'read';

export const CONFIG = {
  /** the sheet: six readings (Q23) */
  trials: 6,
  /** after this many points the student may go on to the graph; null = always all */
  offerSkipAfter: 4 as number | null,
  /** a reading within this many divisions of the needle counts as read right */
  readDiv: 0.5,
  /** further off than this many divisions, practice mode asks to look again */
  retryDiv: 3,
  /** the student's line: full marks within the first gradient error, none from the second */
  graph: { fullWithin: 0.02, noneFrom: 0.1, warnFrom: 0.05 },
  categories: ['procedure', 'readings', 'graph', 'calculation', 'viva'] as readonly Category[],
  weights: { ...DEFAULT_WEIGHTS, procedure: 0.25, readings: 0.25, graph: 0.2 } as CategoryScores,
  procedurePenalty: {
    wrong_placement: 0.05,
    wiring_error: 0.05,
    key_held: 0.15,
    meter_reversed: 0.05,
    meter_overload: 0.1,
    start_low_R: 0.05,
  } as Partial<Record<MistakeTag, number>>,
  hintPenalty: 0.02,
  hintPenaltyMax: 0.1,
  /** the calculation: relative tolerance, and for r (a small difference) also an absolute one */
  calcTolerance: { rel: 0.01, rAbs: 0.02, errRel: 0.05 },
  /**
   * Δr: 'exact' = ΔG/G² (the error of r = 1/G − R₁); 'sheet' = r·ΔG/G as the sheet writes it,
   * which is smaller by r/(r + R₁), about 1/15 (Q23)
   */
  drFormula: 'exact' as 'exact' | 'sheet',
  /** the key held this long at a stretch: practice mode says "release the key", s */
  keyWarnS: 5,
  vivaCount: 5,
};

/** The calculation, as on the sheet. */
export const CALC_STEPS = ['G', 'C', 'r', 'E', 'dr', 'dE'] as const;
export type CalcStep = (typeof CALC_STEPS)[number];

/** Viva questions from the sheet's notes. */
export const VIVA: readonly VivaQuestion[] = [
  { id: 'keyBrief', options: 4, correct: 1 },
  { id: 'steps', options: 4, correct: 3 },
  { id: 'gradient', options: 4, correct: 0 },
  { id: 'intercept', options: 4, correct: 2 },
  { id: 'R1', options: 4, correct: 1 },
  { id: 'voltmeter', options: 4, correct: 3 },
  { id: 'Vzero', options: 4, correct: 0 },
  { id: 'meters', options: 4, correct: 2 },
];

/** Maths shown in the notebook (symbols only, not translated). */
export const FORMULA = {
  circuit: 'E = I r + I R₁ + V',
  line: 'I = −(1/(r + R₁))·V + E/(r + R₁)   →   y = −G x + C',
  calc: [
    'G = (y₁ − y₂)/(x₂ − x₁)',
    'C = y₁ + G x₁',
    'r = 1/G − R₁',
    'E = C/G',
    'Δr = ΔG/G²',
    'ΔE = (ΔC/C + ΔG/G)·E',
  ],
};
