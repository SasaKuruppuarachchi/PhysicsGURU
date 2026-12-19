/**
 * Repeated trials: the lab sheets' mean and mean-deviation error (sheet 28, last page):
 *   L̄ = (L₁ + … + Lₙ)/n,   ΔLᵢ = |L̄ − Lᵢ|,   ΔL = (ΔL₁ + … + ΔLₙ)/n
 * Pure TypeScript.
 */

export interface MeanDeviation {
  mean: number;
  /** |mean − xᵢ| per trial */
  deviations: number[];
  /** mean of the deviations */
  meanDeviation: number;
}

export function meanDeviation(values: readonly number[]): MeanDeviation | null {
  const n = values.length;
  if (n === 0) return null;
  const mean = values.reduce((a, b) => a + b, 0) / n;
  const deviations = values.map((x) => Math.abs(mean - x));
  return { mean, deviations, meanDeviation: deviations.reduce((a, b) => a + b, 0) / n };
}
