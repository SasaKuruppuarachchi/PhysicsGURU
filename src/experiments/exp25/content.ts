/**
 * Sheet 25: the pressure law at constant volume, γV. The bulb of air in a water bath is joined to
 * a mercury manometer; at θR and at 30 … 80 °C while the bath heats, and again while it cools,
 * the mercury in C is set back to the pointer P and M's level read: h = M − P. The mean
 * hθ = (h + h′)/2, the line hθ = Gθ + C and the barometer's h give γV = G/(h + C). Content and
 * scoring configuration; every choice that waits for the teacher (docs/OPEN_QUESTIONS.md Q29)
 * is one value here.
 */
import { DEFAULT_WEIGHTS, type CategoryScores } from '../../sim/scoring';
import type { Category, MistakeTag } from '../../sim/mistakes';
import type { VivaQuestion } from '../../engine/viva';
import { GAS_PARAMS } from '../../sim/gasParams';

export const EXP25_ID = 'exp25';
export const EXP25_VERSION = '0.1.0';

export const STAGE_IDS = [
  'setup',
  'baro',
  'temp',
  'level',
  'table',
  'graph',
  'calc',
  'viva',
  'results',
] as const;
export type StageId = (typeof STAGE_IDS)[number];

/** The stages done again for every temperature. */
export const TRIAL_FIRST: StageId = 'temp';
export const TRIAL_LAST: StageId = 'level';

/** One planned reading: the temperature (null = θR, the room) and the way the bath goes. */
export interface PlannedPoint {
  target: number | null;
  dir: 'up' | 'down';
}

/** θR, then 30 … 80 °C heating, then 80 … 30 °C cooling (the room cannot be reached again). */
export const PLAN: readonly PlannedPoint[] = [
  { target: null, dir: 'up' },
  ...GAS_PARAMS.targets.map((t) => ({ target: t, dir: 'up' as const })),
  ...[...GAS_PARAMS.targets].reverse().map((t) => ({ target: t, dir: 'down' as const })),
];

export const CONFIG = {
  trials: PLAN.length,
  /** after this many points (all the rising ones and three falling) the student may stop */
  offerSkipAfter: (GAS_PARAMS.targets.length + 4) as number | null,
  /** the bath within this of the target counts as there, °C */
  targetBand: 1.5,
  /** a falling reading needs the bath to have been this far above its temperature first, °C */
  overshoot: 1,
  /** hold the temperature this long before reading, lab s (the air in the bulb catches up) */
  holdS: 120,
  /** practice: warn when the mercury in C has risen this far above P (the capillary is at
   * GAS_PARAMS.capillaryAboveMm), mm */
  capillaryWarnMm: 12,
  /** a level read to the rule's 1 mm; the barometer to 0.5 mm */
  readTol: 1,
  baroTol: 0.5,
  /** θ read within this of the thermometer, °C (its division) */
  thetaTol: 0.5,
  /** practice: the mercury in C within this of P before M is read, mm */
  markTol: 1,
  /** while the bath cools, warn once the mercury in C is this far above P, mm (round 10) */
  coolingMarkWarnMm: 3,
  /** the first column worked by hand: relative tolerance (3 significant figures) */
  tableTol: 0.005,
  graph: { fullWithin: 0.03, noneFrom: 0.12, warnFrom: 0.06 },
  categories: ['procedure', 'readings', 'graph', 'calculation', 'viva'] as readonly Category[],
  weights: { ...DEFAULT_WEIGHTS, procedure: 0.25, readings: 0.25, graph: 0.2 } as CategoryScores,
  procedurePenalty: {
    wrong_placement: 0.05,
    poor_stirring: 0.1,
    mercury_in_capillary: 0.2,
  } as Partial<Record<MistakeTag, number>>,
  readingPenalty: { gas_lagging: 0.15, temp_changing: 0.1, off_mark: 0.15 } as Partial<
    Record<MistakeTag, number>
  >,
  hintPenalty: 0.02,
  hintPenaltyMax: 0.1,
  calcTolerance: { rel: 0.01, errRel: 0.05 },
  vivaCount: 5,
};

/** The calculation, as on the sheet: G and C from the student's line, γV = G/(h + C), ΔγV. */
export const CALC_STEPS = ['G', 'C', 'gamma', 'dGamma'] as const;
export type CalcStep = (typeof CALC_STEPS)[number];

/** Viva questions from the sheet's notes (සටහන). */
export const VIVA: readonly VivaQuestion[] = [
  { id: 'hold', options: 4, correct: 1 },
  { id: 'mean', options: 4, correct: 3 },
  { id: 'mark', options: 4, correct: 0 },
  { id: 'dead', options: 4, correct: 2 },
  { id: 'vertical', options: 4, correct: 1 },
  { id: 'lower', options: 4, correct: 3 },
  { id: 'intercept', options: 4, correct: 0 },
  { id: 'glass', options: 4, correct: 2 },
  { id: 'absolute', options: 4, correct: 1 },
];

/** Maths shown in the notebook (symbols only, not translated). */
export const FORMULA = {
  law: 'P = KT ;  Pθ = P₀(1 + γV θ)',
  pressure: 'Pθ = h + hθ  ·  P₀ = h + h₀',
  line: 'hθ = (h + h₀)γV·θ + h₀   →   y = G x + C',
  calc: [
    'G = (y₂ − y₁)/(x₂ − x₁)',
    'C = y₁ − G x₁',
    'γV = G/(h + C)',
    'ΔγV = γV(ΔG/G + Δh/(h + C) + ΔC/(h + C))',
  ],
};

/** an ideal gas's γV, per °C (shown on the results) */
export const IDEAL_GAMMA_TEXT = '3.66 × 10⁻³';
