/**
 * Sheet 33's calculation: from the balance lengths l for six values of R′, the graph of 1/l
 * against 1/R′ is a straight line, 1/l = (R/100)(1/R′) + 1/100, so R = 100·G and
 * ΔR = (ΔG/G)·R. ΔG is the least-squares standard error until the teacher gives the method of
 * the missing pages 11–14 (Q15). Pure TypeScript.
 */
import { fitLeastSquares, type LineFit, type XY } from './linefit';

export interface BridgeReading {
  /** R′, Ω */
  Rp: number;
  /** balance length from A, cm */
  l: number;
}

/** The graph's points: x = 1/R′ (Ω⁻¹), y = 1/l (cm⁻¹). */
export function bridgePoints(readings: readonly BridgeReading[]): XY[] {
  return readings.filter((r) => r.Rp > 0 && r.l > 0).map((r) => ({ x: 1 / r.Rp, y: 1 / r.l }));
}

export interface BridgeResult {
  fit: LineFit;
  /** R = 100 G, Ω, and ΔR = (ΔG/G) R */
  R: number;
  dR: number;
  /** what the intercept should be with no end corrections: 1/100 cm⁻¹ */
  Cideal: number;
}

export function computeBridge(readings: readonly BridgeReading[]): BridgeResult | null {
  const fit = fitLeastSquares(bridgePoints(readings));
  if (!fit) return null;
  const R = 100 * fit.G;
  return { fit, R, dR: Math.abs(fit.dG / fit.G) * R, Cideal: 0.01 };
}

/** One reading on its own: R = R′(100 − l)/l (the bridge equation). */
export function singleR(r: BridgeReading): number {
  return (r.Rp * (100 - r.l)) / r.l;
}

/**
 * With the end corrections λ_A and λ_B (cm) known, 1/(l + λ_A) = (R/(100 + λ))(1/R′) +
 * 1/(100 + λ), λ = λ_A + λ_B: the R this gives (used to check that the model's bias is the end
 * corrections and nothing else).
 */
export function endCorrectedR(
  readings: readonly BridgeReading[],
  endACm: number,
  endBCm: number,
): number | null {
  const fit = fitLeastSquares(readings.map((r) => ({ x: 1 / r.Rp, y: 1 / (r.l + endACm) })));
  return fit ? fit.G * (100 + endACm + endBCm) : null;
}
