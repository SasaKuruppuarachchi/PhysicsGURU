/**
 * Scoring: per-category scores 0..1 → stars, weighted total, XP and the precision badge.
 * Weights are per experiment (content config); defaults from the brief (OPEN_QUESTIONS Q2).
 */

import type { Category } from './mistakes';

export type CategoryScores = Record<Category, number>;

export const DEFAULT_WEIGHTS: CategoryScores = {
  procedure: 0.25,
  readings: 0.2,
  graph: 0.2,
  calculation: 0.25,
  viva: 0.1,
};

export const CATEGORIES: readonly Category[] = [
  'procedure',
  'readings',
  'graph',
  'calculation',
  'viva',
];

export function clamp01(x: number): number {
  return Math.max(0, Math.min(1, x));
}

/** 0..1 → 0..3 stars. */
export function stars(score: number): 0 | 1 | 2 | 3 {
  if (score >= 0.9) return 3;
  if (score >= 0.7) return 2;
  if (score >= 0.4) return 1;
  return 0;
}

export function weightedTotal(
  scores: CategoryScores,
  weights: CategoryScores = DEFAULT_WEIGHTS,
): number {
  let sum = 0;
  let w = 0;
  for (const c of CATEGORIES) {
    sum += clamp01(scores[c]) * weights[c];
    w += weights[c];
  }
  return w > 0 ? sum / w : 0;
}

/** Precision badge: the true value lies within the student's own S ± ΔS. */
export function precisionBadge(S: number, dS: number, trueS: number): boolean {
  return Number.isFinite(S) && Number.isFinite(dS) && Math.abs(S - trueS) <= Math.abs(dS);
}

/** XP: 100 for finishing, up to 300 for the weighted score, +50 for the precision badge. */
export function xpFor(total: number, badge: boolean): number {
  return Math.round(100 + 300 * clamp01(total) + (badge ? 50 : 0));
}

/** Weighted total over the categories an experiment has (no graph → no graph term). */
export function weightedTotalOf(
  scores: Partial<CategoryScores>,
  weights: CategoryScores,
  categories: readonly Category[],
): number {
  let sum = 0;
  let w = 0;
  for (const c of categories) {
    sum += clamp01(scores[c] ?? 0) * weights[c];
    w += weights[c];
  }
  return w > 0 ? sum / w : 0;
}
