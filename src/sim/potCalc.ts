/**
 * The potentiometer sheets' calculations. Pure TypeScript.
 *
 * Sheet 35 (compare the emfs E₁ of the Leclanché and E₂ of the Daniell cell; E = kl):
 * - circuit (a): E₁/E₂ = l₁/l₂, Δ = (Δl/l₁ + Δl/l₂)·E₁/E₂;
 * - circuit (b), the cells in series opposing: E₁/E₂ = l₁′/(l₁′ − l₂′),
 *   Δ = (Δl/l₁′ + Δl/(l₁′ − l₂′) + Δl/(l₁′ − l₂′))·E₁/E₂;
 * - the graph method: l₂″ = (1 − E₂/E₁)·l₁″, so with G the gradient E₁/E₂ = 1/(1 − G) and
 *   Δ = ΔG/(1 − G)·E₁/E₂.
 * Sheet 37 (internal resistance r of a cell): 1/l = (kr/E)(1/R) + k/E, so r = G/C and
 * Δr = r(ΔG/G + ΔC/C).
 * Δl = 0.5 mm, the reading error the sheets give. ΔG and ΔC are the least-squares standard
 * errors, floored by what the reading resolution alone gives, until the teacher gives the method
 * of the missing pages 11–14 (Q15).
 */
import { fitLeastSquares, resolutionErrors, type XY } from './linefit';

/** the sheets' reading error of a balance length, cm [sheet: 0.5 mm] */
export const DL = 0.05;

export interface Ratio {
  ratio: number;
  dRatio: number;
}

export function ratioA(l1: number, l2: number, dl = DL): Ratio | null {
  if (!(l1 > 0 && l2 > 0)) return null;
  const ratio = l1 / l2;
  return { ratio, dRatio: (dl / l1 + dl / l2) * ratio };
}

export function ratioB(l1p: number, l2p: number, dl = DL): Ratio | null {
  const d = l1p - l2p;
  if (!(l1p > 0 && l2p > 0 && d > 0)) return null;
  const ratio = l1p / d;
  return { ratio, dRatio: (dl / l1p + dl / d + dl / d) * ratio };
}

export interface GraphRatio extends Ratio {
  G: number;
  C: number;
  dG: number;
}

/** The graph method from the pairs (x = l₁″, y = l₂″), cm. */
export function ratioGraph(points: readonly XY[], dl = DL): GraphRatio | null {
  const fit = fitLeastSquares(points);
  if (!fit || !(fit.G < 1)) return null;
  const floor = resolutionErrors(points, dl);
  const dG = Math.max(fit.dG, floor?.dG ?? 0);
  return { ...ratioFromG(fit.G, dG), G: fit.G, C: fit.C, dG };
}

export function ratioFromG(G: number, dG: number): Ratio {
  const ratio = 1 / (1 - G);
  return { ratio, dRatio: (Math.abs(dG) / (1 - G)) * ratio };
}

export interface InternalReading {
  /** the box, Ω */
  R: number;
  /** balance length, cm */
  l: number;
}

/** Sheet 37's points: x = 1/R (Ω⁻¹), y = 1/l (cm⁻¹). */
export function internalPoints(readings: readonly InternalReading[]): XY[] {
  return readings.filter((r) => r.R > 0 && r.l > 0).map((r) => ({ x: 1 / r.R, y: 1 / r.l }));
}

export interface InternalResult {
  G: number;
  C: number;
  dG: number;
  dC: number;
  r: number;
  dr: number;
}

export function internalFrom(G: number, C: number, dG: number, dC: number): InternalResult {
  const r = G / C;
  return { G, C, dG, dC, r, dr: Math.abs(r) * (Math.abs(dG / G) + Math.abs(dC / C)) };
}

export function computeInternal(readings: readonly InternalReading[]): InternalResult | null {
  const pts = internalPoints(readings);
  const fit = fitLeastSquares(pts);
  if (!fit || !(fit.C > 0) || !(fit.G > 0)) return null;
  // Δ(1/l) = Δl/l², at the mean l
  const meanL = readings.reduce((a, r) => a + r.l, 0) / readings.length;
  const floor = resolutionErrors(pts, DL / (meanL * meanL));
  return internalFrom(
    fit.G,
    fit.C,
    Math.max(fit.dG, floor?.dG ?? 0),
    Math.max(fit.dC, floor?.dC ?? 0),
  );
}
