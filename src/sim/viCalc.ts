/**
 * Sheet 32's calculation: with the voltmeter across the rheostat, E = I(r + R₁) + V, so the
 * graph of I (mA) against V (mV) is a straight line I = −G·V + C with G = 1/(r + R₁) and
 * C = E/(r + R₁). Then r = 1/G − R₁ and E = C/G (in mV, as the axes are mA and mV).
 *
 * Errors, as the sheet writes them: Δr = r·ΔG/G and ΔE = (ΔC/C + ΔG/G)·E. (The error of
 * r = 1/G − R₁ is ΔG/G², which is larger by (r + R₁)/r; the sheet's form is followed until the
 * teacher says, Q23.) ΔG and ΔC are the least-squares standard errors until the method of the
 * missing pages 11–14 is known (Q15). Pure TypeScript.
 */
import { fitLeastSquares, type LineFit, type XY } from './linefit';

export interface ViReading {
  /** voltmeter, mV */
  V: number;
  /** ammeter, mA */
  I: number;
}

/** The graph's points: x = V (mV), y = I (mA). */
export function viPoints(readings: readonly ViReading[]): XY[] {
  return readings.map((r) => ({ x: r.V, y: r.I }));
}

export interface ViResult {
  fit: LineFit;
  /** G = 1/(r + R₁), Ω⁻¹ (the size of the gradient); C, mA */
  G: number;
  C: number;
  dG: number;
  dC: number;
  /** r, Ω, and E, V */
  r: number;
  E: number;
  /** the sheet's errors, and the exact error of r */
  dr: number;
  dE: number;
  drExact: number;
}

/** r, E and their errors from a line with gradient −G and intercept C (and their errors). */
export function viFromLine(G: number, C: number, dG: number, dC: number, R1: number) {
  const r = 1 / G - R1;
  const EmV = C / G;
  return {
    r,
    E: EmV / 1000,
    dr: Math.abs(r * (dG / G)),
    dE: (Math.abs(dC / C) + Math.abs(dG / G)) * (EmV / 1000),
    drExact: Math.abs(dG) / (G * G),
  };
}

export function computeVI(readings: readonly ViReading[], R1: number): ViResult | null {
  const fit = fitLeastSquares(viPoints(readings));
  if (!fit || !(fit.G < 0)) return null;
  const G = -fit.G;
  return { fit, G, C: fit.C, dG: fit.dG, dC: fit.dC, ...viFromLine(G, fit.C, fit.dG, fit.dC, R1) };
}
