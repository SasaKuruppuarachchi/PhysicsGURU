/**
 * Straight-line graphs (sheets 22, 25, 32, 33, 34, 35, 37): the least-squares line
 * y = G·x + C with the standard errors of G and C, the line a student draws through two handles,
 * and how good that line is. The sheets take ΔG and ΔC from pages 11–14 of the lab book, which
 * are not in the folder (Q15): until the teacher says, ΔG and ΔC are the least-squares standard
 * errors [textbook]. Pure TypeScript.
 */

export interface XY {
  x: number;
  y: number;
}

export interface LineFit {
  /** gradient and intercept */
  G: number;
  C: number;
  /** standard errors of G and C (0 for two points) */
  dG: number;
  dC: number;
  /** coefficient of determination */
  r2: number;
}

/** Least-squares y = G·x + C; null for fewer than two points or no spread in x. */
export function fitLeastSquares(points: readonly XY[]): LineFit | null {
  const n = points.length;
  if (n < 2) return null;
  let sx = 0;
  let sy = 0;
  for (const p of points) {
    sx += p.x;
    sy += p.y;
  }
  const mx = sx / n;
  const my = sy / n;
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (const p of points) {
    sxx += (p.x - mx) ** 2;
    sxy += (p.x - mx) * (p.y - my);
    syy += (p.y - my) ** 2;
  }
  if (sxx === 0) return null;
  const G = sxy / sxx;
  const C = my - G * mx;
  let ss = 0;
  for (const p of points) ss += (p.y - (G * p.x + C)) ** 2;
  const s2 = n > 2 ? ss / (n - 2) : 0;
  const dG = Math.sqrt(s2 / sxx);
  const dC = Math.sqrt(s2 * (1 / n + (mx * mx) / sxx));
  const r2 = syy > 0 ? 1 - ss / syy : 1;
  return { G, C, dG, dC, r2 };
}

/** The line through two points (a student's two handles). */
export function lineThrough(p: XY, q: XY): { G: number; C: number } | null {
  if (p.x === q.x) return null;
  const G = (q.y - p.y) / (q.x - p.x);
  return { G, C: p.y - G * p.x };
}

/** Root-mean-square vertical distance of the points from a line. */
export function rmsResidual(points: readonly XY[], line: { G: number; C: number }): number {
  if (points.length === 0) return 0;
  let s = 0;
  for (const p of points) s += (p.y - (line.G * p.x + line.C)) ** 2;
  return Math.sqrt(s / points.length);
}

export interface LineQuality {
  /** (student G − best G) / best G */
  gradientError: number;
  /** the student's line misses the points by this much more than the best line does, in units
   * of the spread of y (0 = as good as the best line) */
  extraMiss: number;
}

/** How a student's line compares with the least-squares line through the same points. */
export function lineQuality(
  points: readonly XY[],
  student: { G: number; C: number },
  best: { G: number; C: number },
): LineQuality {
  const ys = points.map((p) => p.y);
  const spread = Math.max(...ys) - Math.min(...ys) || 1;
  return {
    gradientError: best.G !== 0 ? (student.G - best.G) / best.G : 0,
    extraMiss: (rmsResidual(points, student) - rmsResidual(points, best)) / spread,
  };
}

/**
 * Least-squares y = G·x through the origin (C = 0), for a law with no intercept (sheet 35's
 * l₂″ = G·l₁″). Points at x = 0 add nothing; null for no point off x = 0.
 */
export function fitThroughOrigin(points: readonly XY[]): LineFit | null {
  const pts = points.filter((p) => p.x !== 0);
  const sxx = pts.reduce((a, p) => a + p.x * p.x, 0);
  if (pts.length === 0 || !(sxx > 0)) return null;
  const G = pts.reduce((a, p) => a + p.x * p.y, 0) / sxx;
  const ss = pts.reduce((a, p) => a + (p.y - G * p.x) ** 2, 0);
  const syy = pts.reduce((a, p) => a + p.y * p.y, 0);
  const dG = pts.length > 1 ? Math.sqrt(ss / (pts.length - 1) / sxx) : 0;
  return { G, C: 0, dG, dC: 0, r2: syy > 0 ? 1 - ss / syy : 1 };
}

/**
 * The standard errors of G and C that the reading uncertainty alone gives: least squares with a
 * known uncertainty σ_y of each y value (x taken as exact) [textbook]. A floor for ΔG and ΔC when
 * the points happen to lie on a line to the reading resolution (the scatter is then 0).
 */
export function resolutionErrors(
  points: readonly XY[],
  sigmaY: number,
): { dG: number; dC: number } | null {
  const n = points.length;
  if (n < 2) return null;
  const mx = points.reduce((a, p) => a + p.x, 0) / n;
  const sxx = points.reduce((a, p) => a + (p.x - mx) ** 2, 0);
  if (!(sxx > 0)) return null;
  return { dG: sigmaY / Math.sqrt(sxx), dC: sigmaY * Math.sqrt(1 / n + (mx * mx) / sxx) };
}
