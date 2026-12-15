/**
 * Experiment 26 content and scoring configuration (per experiment; the teacher may tune these —
 * see docs/OPEN_QUESTIONS.md).
 */
import { DEFAULT_ERROR_FORMULA, type ErrorFormula } from '../../sim/calc';
import { DEFAULT_WEIGHTS, type CategoryScores } from '../../sim/scoring';
import type { MistakeTag } from '../../sim/mistakes';

export const EXP26_ID = 'exp26';
export const EXP26_VERSION = '0.1.0';

export const STAGE_IDS = ['setup', 'm1', 'm2', 'heat', 'transfer', 'mix', 'm3', 'next'] as const;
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
};
