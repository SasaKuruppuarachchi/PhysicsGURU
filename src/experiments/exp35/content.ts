/**
 * Sheet 35: comparing the emfs of two cells with a potentiometer. The Leclanché cell E₁ and the
 * Daniell cell E₂ are balanced on the 4 m wire: each alone with circuit (a) (E₁/E₂ = l₁/l₂), then
 * E₁ alone and the two in series opposing with circuit (b) (E₁/E₂ = l₁′/(l₁′ − l₂′)); then with
 * the larger driver and R₀ in series, pairs (l₁″, l₂″) for several R₀ on a graph l₂″ = (1 − E₂/E₁)l₁″
 * (E₁/E₂ = 1/(1 − G)). Content and scoring configuration; every choice that waits for the teacher
 * (docs/OPEN_QUESTIONS.md Q25) is one value here.
 */
import { DEFAULT_WEIGHTS, type CategoryScores } from '../../sim/scoring';
import type { Category, MistakeTag } from '../../sim/mistakes';
import type { VivaQuestion } from '../../engine/viva';

export const EXP35_ID = 'exp35';
export const EXP35_VERSION = '0.1.0';

export const STAGE_IDS = [
  'setup',
  'wire',
  'balance',
  'rewire',
  'ratios',
  'power',
  'graph',
  'calc',
  'viva',
  'results',
] as const;
export type StageId = (typeof STAGE_IDS)[number];

/** One planned balance. */
export interface PlannedBalance {
  method: 'a' | 'b' | 'g';
  q: 'C' | 'D';
}

/** R₀ values suggested for the graph method's pairs, Ω (any distinct values that balance do). */
export const R0_PLAN = [0, 5, 10, 15, 20] as const;

/** (a): Q to C, Q to D; (b): Q to C, Q to D; then a C and D pair for each R₀. */
export function planFor(pairs: number): PlannedBalance[] {
  const out: PlannedBalance[] = [
    { method: 'a', q: 'C' },
    { method: 'a', q: 'D' },
    { method: 'b', q: 'C' },
    { method: 'b', q: 'D' },
  ];
  for (let i = 0; i < pairs; i++) out.push({ method: 'g', q: 'C' }, { method: 'g', q: 'D' });
  return out;
}

export const CONFIG = {
  pairs: R0_PLAN.length as number,
  /** after this many pairs the student may stop (a line through the origin needs few) */
  offerStopAfterPairs: 3 as number | null,
  /** l read to the scale's 0.1 cm */
  readTol: 0.1,
  /** the jockey within this of the balance point, cm */
  balanceTol: 0.3,
  /** practice: a length further than this from the balance point must be read again, cm */
  redoFromCm: 1,
  graph: { fullWithin: 0.02, noneFrom: 0.1, warnFrom: 0.05 },
  categories: ['procedure', 'readings', 'graph', 'calculation', 'viva'] as readonly Category[],
  weights: { ...DEFAULT_WEIGHTS, procedure: 0.25, readings: 0.25, graph: 0.2 } as CategoryScores,
  procedurePenalty: {
    wrong_placement: 0.05,
    wiring_error: 0.05,
    no_protection: 0.1,
    galvo_slam: 0.1,
    jockey_dragged: 0.15,
  } as Partial<Record<MistakeTag, number>>,
  hintPenalty: 0.02,
  hintPenaltyMax: 0.1,
  calcTolerance: { rel: 0.005, errRel: 0.1 },
  minTap: 0.35,
  nullDiv: 0.5,
  vivaCount: 5,
};

/** Circuits (a) and (b), worked by hand after their four balances. */
export const RATIO_STEPS = ['a', 'dA', 'b', 'dB'] as const;
export type RatioStep = (typeof RATIO_STEPS)[number];

/** The graph method: G from the student's line, E₁/E₂ = 1/(1 − G), its error. */
export const CALC_STEPS = ['G', 'ratio', 'dRatio'] as const;
export type CalcStep = (typeof CALC_STEPS)[number];

/** Viva questions from the sheet's notes. */
export const VIVA: readonly VivaQuestion[] = [
  { id: 'constant', options: 4, correct: 2 },
  { id: 'driver', options: 4, correct: 0 },
  { id: 'nobalance', options: 4, correct: 3 },
  { id: 'drag', options: 4, correct: 1 },
  { id: 'protect', options: 4, correct: 2 },
  { id: 'nocurrent', options: 4, correct: 0 },
  { id: 'opposing', options: 4, correct: 3 },
  { id: 'gradient', options: 4, correct: 1 },
];

/** Maths shown in the notebook (symbols only, not translated). */
export const FORMULA = {
  balance: 'E = k·l',
  a: ['E₁/E₂ = l₁/l₂', 'Δ(E₁/E₂) = (Δl/l₁ + Δl/l₂)·E₁/E₂'],
  b: [
    'E₁ = k·l₁′  ·  E₁ − E₂ = k·l₂′   →   E₁/E₂ = l₁′/(l₁′ − l₂′)',
    'Δ(E₁/E₂) = (Δl/l₁′ + Δl/(l₁′ − l₂′) + Δl/(l₁′ − l₂′))·E₁/E₂',
  ],
  line: 'l₂″ = (1 − E₂/E₁)·l₁″   →   y = G x',
  g: ['G = (y₂ − y₁)/(x₂ − x₁)', 'E₁/E₂ = 1/(1 − G)', 'Δ(E₁/E₂) = ΔG/(1 − G) · E₁/E₂'],
  dl: 'Δl = 0.05 cm',
};
