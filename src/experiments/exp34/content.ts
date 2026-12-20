/**
 * Sheet 34: the temperature coefficient of resistance α with a metre bridge. The coil in a
 * water bath is balanced against the resistance box at θR and at 30 … 70 °C while the bath
 * heats, and again at the same temperatures while it cools; the mean l gives Rθ, the line
 * Rθ = (αR₀)θ + R₀ gives α = G/C. Content and scoring configuration; every choice that waits
 * for the teacher (docs/OPEN_QUESTIONS.md Q24) is one value here.
 */
import { DEFAULT_WEIGHTS, type CategoryScores } from '../../sim/scoring';
import type { Category, MistakeTag } from '../../sim/mistakes';
import type { VivaQuestion } from '../../engine/viva';
import { ALPHA_PARAMS } from '../../sim/alphaParams';

export const EXP34_ID = 'exp34';
export const EXP34_VERSION = '0.1.0';

export const STAGE_IDS = [
  'setup',
  'wire',
  'temp',
  'balance',
  'table',
  'graph',
  'calc',
  'viva',
  'results',
] as const;
export type StageId = (typeof STAGE_IDS)[number];

/** The stages done again for every temperature. */
export const TRIAL_FIRST: StageId = 'temp';
export const TRIAL_LAST: StageId = 'balance';

/** One planned balance: the temperature (null = θR, the room) and the way the bath goes. */
export interface PlannedPoint {
  target: number | null;
  dir: 'up' | 'down';
}

/** θR, then 30 … 70 °C heating, then 70 … 30 °C cooling (the room cannot be reached again). */
export const PLAN: readonly PlannedPoint[] = [
  { target: null, dir: 'up' },
  ...ALPHA_PARAMS.targets.map((t) => ({ target: t, dir: 'up' as const })),
  ...[...ALPHA_PARAMS.targets].reverse().map((t) => ({ target: t, dir: 'down' as const })),
];

export const CONFIG = {
  trials: PLAN.length,
  /** after this many points (all the rising ones and two falling) the student may stop */
  offerSkipAfter: (ALPHA_PARAMS.targets.length + 3) as number | null,
  /** the bath within this of the target counts as there, °C */
  targetBand: 1.5,
  /** a falling reading needs the bath to have been this far above its temperature first, °C */
  overshoot: 1,
  middle: { from: 30, to: 70 },
  readTol: 0.1,
  balanceTol: 0.2,
  /** θ read within this of the thermometer, °C (its division) */
  thetaTol: 0.5,
  /** the first column worked by hand: relative tolerance (3 significant figures) */
  tableTol: 0.005,
  graph: { fullWithin: 0.03, noneFrom: 0.12, warnFrom: 0.06 },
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
    poor_stirring: 0.1,
  } as Partial<Record<MistakeTag, number>>,
  readingPenalty: { coil_lagging: 0.15, temp_changing: 0.1 } as Partial<Record<MistakeTag, number>>,
  hintPenalty: 0.02,
  hintPenaltyMax: 0.1,
  calcTolerance: { rel: 0.01, errRel: 0.05 },
  minTap: 0.35,
  nullDiv: 0.5,
  vivaCount: 5,
};

/** The calculation, as on the sheet: G and C from the student's line, α = G/C, Δα. */
export const CALC_STEPS = ['G', 'C', 'alpha', 'dAlpha'] as const;
export type CalcStep = (typeof CALC_STEPS)[number];

/** Viva questions from the sheet's notes. */
export const VIVA: readonly VivaQuestion[] = [
  { id: 'stir', options: 4, correct: 1 },
  { id: 'hold', options: 4, correct: 3 },
  { id: 'mean', options: 4, correct: 0 },
  { id: 'insulated', options: 4, correct: 2 },
  { id: 'middle', options: 4, correct: 1 },
  { id: 'leads', options: 4, correct: 3 },
  { id: 'intercept', options: 4, correct: 0 },
  { id: 'gradient', options: 4, correct: 2 },
];

/** Maths shown in the notebook (symbols only, not translated). */
export const FORMULA = {
  bridge: 'Rθ/l = R/(100 − l)   →   Rθ = R·l/(100 − l)',
  line: 'Rθ = R₀(1 + αθ) = (αR₀)·θ + R₀   →   y = G x + C',
  calc: ['G = (y₂ − y₁)/(x₂ − x₁)  ·  C = y₁ − G x₁', 'α = G/C  ·  Δα = α(ΔG/G + ΔC/C)'],
};
