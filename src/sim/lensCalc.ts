/**
 * Sheets 22(i) and 22(ii): the focal length from a graph of 1/v against 1/u. With the sheets'
 * sign convention (positive towards the object) 1/v = 1/u + 1/f, so the intercept C = 1/f and
 * f = 1/C; Δf = |f|·ΔC/|C|. Δu = Δv = Δx = Δy = 1 mm (the rule's least count). ΔC is the
 * least-squares standard error, floored by what the reading resolution alone gives, until the
 * teacher gives the method of the missing pages 11–14 (Q15).
 */
import { fitLeastSquares, resolutionErrors, type XY } from './linefit';

/** the reading error of every distance on the rule, cm [sheet: 1 mm] */
export const DX = 0.1;

/** One reading: a real image (u, v with v < 0) or a virtual one (u, x, y: v = y − x > 0). */
export type LensReading =
  { kind: 'real'; u: number; v: number } | { kind: 'virtual'; u: number; x: number; y: number };

/** v in the sheets' convention, cm. */
export function vOf(r: LensReading): number {
  return r.kind === 'real' ? r.v : r.y - r.x;
}

/** The graph's points: x = 1/u, y = 1/v (cm⁻¹). */
export function lensPoints(readings: readonly LensReading[]): XY[] {
  return readings
    .filter((r) => r.u > 0 && vOf(r) !== 0)
    .map((r) => ({ x: 1 / r.u, y: 1 / vOf(r) }));
}

export interface FocalResult {
  G: number;
  C: number;
  dG: number;
  dC: number;
  f: number;
  df: number;
}

export function focalFrom(G: number, C: number, dG: number, dC: number): FocalResult {
  const f = 1 / C;
  return { G, C, dG, dC, f, df: Math.abs(f) * Math.abs(dC / C) };
}

export function computeFocal(readings: readonly LensReading[]): FocalResult | null {
  const pts = lensPoints(readings);
  const fit = fitLeastSquares(pts);
  if (!fit || fit.C === 0) return null;
  // Δ(1/v) = Δv/v², at the mean |v|
  const meanV = readings.reduce((a, r) => a + Math.abs(vOf(r)), 0) / readings.length;
  const floor = resolutionErrors(pts, DX / (meanV * meanV));
  return focalFrom(
    fit.G,
    fit.C,
    Math.max(fit.dG, floor?.dG ?? 0),
    Math.max(fit.dC, floor?.dC ?? 0),
  );
}
