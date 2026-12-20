/**
 * Sheet 34's calculation: at each temperature the mean of the rising and falling balance
 * lengths, Rθ = R·l/(100 − l), the straight line Rθ = (αR₀)θ + R₀, α = G/C and
 * Δα = α(ΔG/G + ΔC/C). Pure TypeScript.
 */
import { fitLeastSquares, resolutionErrors, type XY } from './linefit';

export interface AlphaReading {
  /** the thermometer as read, °C */
  theta: number;
  /** balance length, cm from A */
  l: number;
  /** the box in the right gap, Ω */
  R: number;
}

/** One column of the calculation table: the rising and (if taken) falling readings. */
export interface AlphaColumn {
  up: AlphaReading;
  down?: AlphaReading | null;
}

/** Rθ from one balance, Ω. */
export function rTheta(R: number, l: number): number {
  return (R * l) / (100 - l);
}

/**
 * A column's point: the sheet's mean l with its R; if the box was changed between the rising
 * and falling readings, the mean of the two Rθ (the mean l would mix two bridges).
 */
export function columnPoint(c: AlphaColumn): { theta: number; l: number; Rtheta: number } {
  const d = c.down;
  if (!d) return { theta: c.up.theta, l: c.up.l, Rtheta: rTheta(c.up.R, c.up.l) };
  const theta = (c.up.theta + d.theta) / 2;
  const l = (c.up.l + d.l) / 2;
  const Rtheta =
    c.up.R === d.R ? rTheta(c.up.R, l) : (rTheta(c.up.R, c.up.l) + rTheta(d.R, d.l)) / 2;
  return { theta, l, Rtheta };
}

export function alphaPoints(cols: readonly AlphaColumn[]): XY[] {
  return cols.map((c) => {
    const p = columnPoint(c);
    return { x: p.theta, y: p.Rtheta };
  });
}

export interface AlphaResult {
  G: number;
  C: number;
  dG: number;
  dC: number;
  alpha: number;
  dAlpha: number;
}

/**
 * The reading uncertainty of a point in Rθ: Δl = 1 mm on the balance [sheet] carried through
 * R·l/(100 − l), and Δθ = 0.5 °C [sheet] carried through the gradient.
 */
export function pointSigma(R: number, l: number, G: number): number {
  const dRdl = (R * 100) / (100 - l) ** 2;
  return Math.hypot(dRdl * 0.1, G * 0.5) / 2;
}

/** α from the least-squares line, with ΔG and ΔC floored by the reading resolution. */
export function alphaFromPoints(points: readonly XY[], sigma = 0): AlphaResult | null {
  const fit = fitLeastSquares(points);
  if (!fit || !(fit.C > 0)) return null;
  const floor = sigma > 0 ? resolutionErrors(points, sigma) : null;
  const dG = Math.max(fit.dG, floor?.dG ?? 0);
  const dC = Math.max(fit.dC, floor?.dC ?? 0);
  const alpha = fit.G / fit.C;
  return {
    G: fit.G,
    C: fit.C,
    dG,
    dC,
    alpha,
    dAlpha: Math.abs(alpha) * (dG / Math.abs(fit.G) + dC / fit.C),
  };
}

export function computeAlpha(cols: readonly AlphaColumn[]): AlphaResult | null {
  const pts = alphaPoints(cols);
  const first = cols[0];
  const rough = fitLeastSquares(pts);
  const sigma = first && rough ? pointSigma(first.up.R, first.up.l, rough.G) : 0;
  return alphaFromPoints(pts, sigma);
}
