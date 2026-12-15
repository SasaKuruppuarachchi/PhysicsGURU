/**
 * Experiment 26 content and scoring configuration (per experiment; the teacher may tune these —
 * see docs/OPEN_QUESTIONS.md).
 */
import { DEFAULT_ERROR_FORMULA, type ErrorFormula } from '../../sim/calc';
import { DEFAULT_WEIGHTS, type CategoryScores } from '../../sim/scoring';
import type { MistakeTag } from '../../sim/mistakes';

export const EXP26_ID = 'exp26';
export const EXP26_VERSION = '0.1.0';

export const STAGE_IDS = [
  'setup',
  'm1',
  'm2',
  'heat',
  'transfer',
  'mix',
  'm3',
  'graph',
  'calc',
  'viva',
  'results',
] as const;
export type StageId = (typeof STAGE_IDS)[number];

export const CONFIG = {
  /** OPEN_QUESTIONS Q1: which ΔS formula to teach */
  errorFormula: DEFAULT_ERROR_FORMULA as ErrorFormula,
  /** OPEN_QUESTIONS Q2: weights of the five star categories */
  weights: DEFAULT_WEIGHTS as CategoryScores,
  /** heating readings every N s after boiling starts (sheet: every minute) */
  heatingInterval: 60,
  /** θ–t table interval, s (sheet: 15 s) */
  tableInterval: 15,
  /** minimum minutes of readings after the maximum (sheet: 4–5) */
  minCoolingMinutes: 4,
  /** pour rate while holding, kg per real second */
  pourRate: 0.018,
  /** removing water, kg per tap */
  removeStep: 0.002,
  /** tap-to-stir duration, simulated s */
  stirTap: 5,
  /** penalties from the procedure score per mistake tag (counted once each) */
  procedurePenalty: {
    missing_screen: 0.15,
    wrong_placement: 0.05,
    overfill: 0.15,
    underfill: 0.1,
    early_transfer: 0.2,
    steady_not_checked: 0.1,
    late_stopwatch: 0.1,
    splash: 0.15,
    spill: 0.15,
    slow_transfer: 0.1,
    poor_stirring: 0.15,
    lid_off: 0.1,
  } as Partial<Record<MistakeTag, number>>,
  /** each hint used costs this much of the procedure score, up to hintPenaltyMax */
  hintPenalty: 0.02,
  hintPenaltyMax: 0.1,
  /** penalties from the graph score */
  graphPenalty: {
    graph_theta1_wrong: 0.3,
    graph_rise_points: 0.3,
    no_cooling_correction: 0.3,
    short_cooling: 0.2,
  } as Partial<Record<MistakeTag, number>>,
  /** θm entered wrong at the first try (and not simply θ₁) */
  thetaMWrongPenalty: 0.2,
  /** θm tolerance, °C */
  thetaMTol: 0.06,
  /** calculation checker tolerances (relative / absolute) per step */
  calcTolerance: {
    sampleMass: { abs: 0.006 },
    waterMass: { abs: 0.006 },
    sampleFall: { abs: 0.06 },
    waterRise: { abs: 0.06 },
    S: { rel: 0.01 },
    dS: { rel: 0.05 },
  } as Record<string, { rel?: number; abs?: number }>,
  /** viva: questions per attempt (drawn from VIVA by seed) */
  vivaCount: 5,
};

/** Calculation steps in the order of the sheet. */
export const CALC_STEPS = [
  'sampleMass',
  'waterMass',
  'sampleFall',
  'waterRise',
  'S',
  'dS',
] as const;
export type CalcStep = (typeof CALC_STEPS)[number];

/**
 * Viva questions from the sheet's precautions and sources of error. Text lives in the locale
 * bundle as viva.<id>.q / .o<n> / .why; `correct` is the index of the right option.
 */
export const VIVA: readonly { id: string; options: number; correct: number }[] = [
  { id: 'walls', options: 4, correct: 1 },
  { id: 'evaporation', options: 4, correct: 2 },
  { id: 'fill', options: 4, correct: 0 },
  { id: 'transfer', options: 4, correct: 3 },
  { id: 'pieces', options: 4, correct: 1 },
  { id: 'polish', options: 4, correct: 0 },
  { id: 'room', options: 4, correct: 2 },
  { id: 'repeat', options: 4, correct: 3 },
];

/** Maths shown in the lab notebook (symbols only, not translated). */
export const FORMULA = {
  main: '(m₃ − m₂)·S·(θs − θm) = [(m₂ − m₁)·Sw + m₁·Sc]·(θm − θR)',
  constants: 'Sw = 4200 J kg⁻¹ K⁻¹ · Sc = 385 J kg⁻¹ K⁻¹',
  uncertainties: 'Δm = 0.01 g · Δθ = 0.1 °C (θR, θm) · Δθs = 0.5 °C',
  corrected: [
    'ΔS/S = ΔC/C + ΔR/R + ΔM/M + ΔF/F',
    'C = (m₂ − m₁)·Sw + m₁·Sc,  ΔC = Sw·2Δm + Sc·Δm',
    'R = θm − θR,  ΔR = 2Δθ',
    'M = m₃ − m₂,  ΔM = 2Δm',
    'F = θs − θm,  ΔF = Δθs + Δθ',
  ],
  sheet: [
    'ΔS/S = Δm/m₂ + 2Δm/m₁ + Δm/(m₃−m₂) + Δm/(m₃−m₂) + Δθ/θm + Δθ/θR + Δθ/(θs−θm)',
    'Δθ = 0.1 °C',
  ],
};
