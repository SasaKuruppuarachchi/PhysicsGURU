/**
 * Sheet 25's calculation: at each temperature hθ = (h + h′)/2, the straight line hθ = Gθ + C
 * (C = h₀, the level difference at 0 °C), γV = G/(h_atm + C) and
 * ΔγV = γV·(ΔG/G + Δh_atm/(h_atm + C) + ΔC/(h_atm + C)). Pure TypeScript.
 */
import { fitLeastSquares, resolutionErrors, type XY } from './linefit';

export interface GasReading {
  /** the thermometer as read, °C */
  theta: number;
  /** M above C as read, mm */
  h: number;
}

/** One column: the rising and (if taken) falling readings at one temperature. */
export interface GasColumn {
  up: GasReading;
  down?: GasReading | null;
}

/** A column's point: θ and hθ = (h + h′)/2 (the rising reading alone if there is no falling). */
export function columnPoint(c: GasColumn): XY {
  const d = c.down;
  if (!d) return { x: c.up.theta, y: c.up.h };
  return { x: (c.up.theta + d.theta) / 2, y: (c.up.h + d.h) / 2 };
}

export interface GammaResult {
  G: number;
  C: number;
  dG: number;
  dC: number;
  gamma: number;
  dGamma: number;
}

/** Reading uncertainty of hθ: Δh = 1 mm on the rule and Δθ = 0.5 °C through G [sheet], halved
 *  for the mean of two readings. */
export function pointSigma(G: number): number {
  return Math.hypot(1, G * 0.5) / 2;
}

/** γV from the points and the barometer: the least-squares line, its errors floored by the
 *  reading resolution, and Δh_atm. */
export function gammaFromPoints(
  points: readonly XY[],
  atmosphere: number,
  dAtmosphere = 0.1,
): GammaResult | null {
  const fit = fitLeastSquares(points);
  if (!fit || !(fit.G > 0)) return null;
  const floor = resolutionErrors(points, pointSigma(fit.G));
  const dG = Math.max(fit.dG, floor?.dG ?? 0);
  const dC = Math.max(fit.dC, floor?.dC ?? 0);
  const p0 = atmosphere + fit.C;
  if (!(p0 > 0)) return null;
  const gamma = fit.G / p0;
  return {
    G: fit.G,
    C: fit.C,
    dG,
    dC,
    gamma,
    dGamma: gamma * (dG / fit.G + dAtmosphere / p0 + dC / p0),
  };
}

export function computeGamma(cols: readonly GasColumn[], atmosphere: number): GammaResult | null {
  return gammaFromPoints(cols.map(columnPoint), atmosphere);
}
