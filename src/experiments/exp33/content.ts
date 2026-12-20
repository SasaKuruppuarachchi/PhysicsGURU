/**
 * Sheet 33: an unknown resistance with a metre bridge. Balance lengths l for six values of R′,
 * the graph of 1/l against 1/R′, and R = 100 G. Content and scoring configuration; every choice
 * that waits for the teacher (docs/OPEN_QUESTIONS.md Q22) is one value here.
 */
import { DEFAULT_WEIGHTS, type CategoryScores } from '../../sim/scoring';
import type { Category, MistakeTag } from '../../sim/mistakes';
import type { VivaQuestion } from '../../engine/viva';

export const EXP33_ID = 'exp33';
export const EXP33_VERSION = '0.1.0';

export const STAGE_IDS = [
  'setup',
  'wire',
  'setR',
  'balance',
  'table',
  'graph',
  'calc',
  'viva',
  'results',
] as const;
export type StageId = (typeof STAGE_IDS)[number];

/** The stages done again for every value of R′. */
export const TRIAL_FIRST: StageId = 'setR';
export const TRIAL_LAST: StageId = 'balance';

export const CONFIG = {
  /** the sheet: six values of R′ (Q22) */
  trials: 6,
  /** after this many points the student may go on to the graph; null = always all */
  offerSkipAfter: 4 as number | null,
  /** a balance outside this range is "near the end", cm (the sheet: keep it near the middle) */
  middle: { from: 30, to: 70 },
  /** l read within this of the scale under the jockey, cm (the mm scale) */
  readTol: 0.1,
  /** the jockey within this of the true balance counts as balanced, cm */
  balanceTol: 0.2,
  /** the first row of the table worked by hand: relative tolerance (3 significant figures) */
  tableTol: 0.005,
  /** the student's line: full marks within the first gradient error, none from the second */
  graph: { fullWithin: 0.02, noneFrom: 0.1, warnFrom: 0.05 },
  categories: ['procedure', 'readings', 'graph', 'calculation', 'viva'] as readonly Category[],
  weights: { ...DEFAULT_WEIGHTS, procedure: 0.25, readings: 0.25, graph: 0.2 } as CategoryScores,
  procedurePenalty: {
    wrong_placement: 0.05,
    swapped_gaps: 0.05,
    wiring_error: 0.05,
    no_protection: 0.1,
    galvo_slam: 0.1,
    jockey_dragged: 0.15,
    cell_left_on: 0.1,
    balance_near_end: 0.05,
  } as Partial<Record<MistakeTag, number>>,
  hintPenalty: 0.02,
  hintPenaltyMax: 0.1,
  calcTolerance: { rel: 0.01 },
  /** a tap keeps the jockey on the wire at least this long, s (the needle needs time to move) */
  minTap: 0.35,
  /** "no deflection" notice when the needle stays within this many divisions with k₁ closed */
  nullDiv: 0.5,
  vivaCount: 5,
};

/** The calculation, as on the sheet: G and C from the student's line, R = 100 G, ΔR = (ΔG/G)R. */
export const CALC_STEPS = ['G', 'C', 'R', 'dR'] as const;
export type CalcStep = (typeof CALC_STEPS)[number];

/** Viva questions from the sheet's notes. */
export const VIVA: readonly VivaQuestion[] = [
  { id: 'middle', options: 4, correct: 2 },
  { id: 'drag', options: 4, correct: 0 },
  { id: 'protect', options: 4, correct: 1 },
  { id: 'emf', options: 4, correct: 3 },
  { id: 'intercept', options: 4, correct: 1 },
  { id: 'gradient', options: 4, correct: 2 },
  { id: 'centreZero', options: 4, correct: 0 },
  { id: 'keyOpen', options: 4, correct: 3 },
];

/** Maths shown in the notebook (symbols only, not translated). */
export const FORMULA = {
  bridge: 'R′/l = R/(100 − l)',
  line: '1/l = (R/100)·(1/R′) + 1/100   →   y = G x + C',
  calc: ['G = (y₂ − y₁)/(x₂ − x₁)  ·  C = y₁ − G x₁', 'R = 100 G  ·  ΔR = (ΔG/G)·R'],
};
