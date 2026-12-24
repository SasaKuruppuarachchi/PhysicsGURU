/**
 * Sheet 37: the internal resistance r of a Leclanché cell with a potentiometer. The box R is
 * joined across the cell through k₁; for each R the balance length l gives E·R/(R + r) = k·l, so
 * 1/l = (kr/E)(1/R) + k/E. A graph of 1/l against 1/R has gradient G = kr/E and intercept
 * C = k/E, and r = G/C, Δr = r(ΔG/G + ΔC/C). Content and scoring configuration; every choice that
 * waits for the teacher (docs/OPEN_QUESTIONS.md Q26) is one value here.
 */
import { DEFAULT_WEIGHTS, type CategoryScores } from '../../sim/scoring';
import type { Category, MistakeTag } from '../../sim/mistakes';
import type { VivaQuestion } from '../../engine/viva';

export const EXP37_ID = 'exp37';
export const EXP37_VERSION = '0.1.0';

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

/** The sheet's table: R₁ … R₆, Ω. */
export const R_PLAN = [10, 15, 20, 25, 30, 35] as const;

export const CONFIG = {
  readings: R_PLAN.length as number,
  /** after this many readings the student may stop (a line needs few) */
  offerStopAfter: 4 as number | null,
  /** the box R must be at least this (the sheet: never a small R), Ω */
  minR: 5,
  /** l read to the scale's 0.1 cm */
  readTol: 0.1,
  /** the jockey within this of the balance point, cm */
  balanceTol: 0.3,
  /** practice: a length further than this from the balance point must be read again, cm */
  redoFromCm: 1,
  /** 1/R and 1/l in the table: within this fraction */
  tableTol: 0.005,
  /** k₁ closed this long without a break: a warning (the cell is left on at POT_PARAMS.tags) */
  loadWarnS: 20,
  graph: { fullWithin: 0.04, noneFrom: 0.15, warnFrom: 0.08 },
  categories: ['procedure', 'readings', 'graph', 'calculation', 'viva'] as readonly Category[],
  weights: { ...DEFAULT_WEIGHTS, procedure: 0.25, readings: 0.25, graph: 0.2 } as CategoryScores,
  procedurePenalty: {
    wrong_placement: 0.05,
    wiring_error: 0.05,
    no_protection: 0.1,
    galvo_slam: 0.1,
    jockey_dragged: 0.15,
    cell_left_on: 0.15,
  } as Partial<Record<MistakeTag, number>>,
  hintPenalty: 0.02,
  hintPenaltyMax: 0.1,
  calcTolerance: { rel: 0.01, errRel: 0.1 },
  minTap: 0.35,
  nullDiv: 0.5,
  vivaCount: 5,
};

/** One column worked by hand in the table: 1/R and 1/l (in 10⁻³ cm⁻¹). */
export const TABLE_STEPS = ['invR', 'invL'] as const;
export type TableStep = (typeof TABLE_STEPS)[number];

/** From the student's line: G, C, r = G/C, Δr. */
export const CALC_STEPS = ['G', 'C', 'r', 'dr'] as const;
export type CalcStep = (typeof CALC_STEPS)[number];

/** 1/l is plotted in units of 10⁻³ cm⁻¹ so the numbers are easy to read. */
export const Y_SCALE = 1000;

/** Viva questions from the sheet's notes. */
export const VIVA: readonly VivaQuestion[] = [
  { id: 'why', options: 4, correct: 1 },
  { id: 'brief', options: 4, correct: 3 },
  { id: 'smallR', options: 4, correct: 0 },
  { id: 'intercept', options: 4, correct: 2 },
  { id: 'longwire', options: 4, correct: 0 },
  { id: 'nocurrent', options: 4, correct: 3 },
  { id: 'drag', options: 4, correct: 1 },
  { id: 'emf', options: 4, correct: 2 },
];

/** Maths shown in the notebook (symbols only, not translated). */
export const FORMULA = {
  balance: 'V = E·R/(R + r) = k·l',
  line: '1/l = (kr/E)·(1/R) + k/E   →   y = G x + C',
  calc: ['G = (y₂ − y₁)/(x₂ − x₁)', 'C = y₁ − G x₁', 'r = G/C', 'Δr = r(ΔG/G + ΔC/C)'],
  dl: 'Δl = 0.05 cm',
};
