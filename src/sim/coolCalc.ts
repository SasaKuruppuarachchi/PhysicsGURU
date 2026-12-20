/**
 * Calculations of the method of cooling (teacher's sheet 27). Pure TypeScript.
 *
 * At the same temperature θ′ the calorimeter loses heat at the same rate with either content:
 *   (m·s_c + m_w·s_w)·(dθ/dt)_w = (m·s_c + m_l·s_l)·(dθ/dt)_l
 * The sheet reads each rate off a tangent at θ′: tan β = (θ₁ − θ₂)/t, where t is the time the
 * tangent takes between the lines θ₁ and θ₂. With m_w = m₁ − m and m_l = m₂ − m:
 *   s_l = { [m·s_c + (m₁ − m)·s_w]·t_l / t_w − m·s_c } / (m₂ − m)
 */

import { meanDeviation, type MeanDeviation } from './trials';

export interface CoolPoint {
  /** time from the first reading, s */
  t: number;
  /** temperature, °C */
  temp: number;
}

export interface CoolMasses {
  /** calorimeter with stirrer and lid, kg */
  m: number;
  /** with the water, kg */
  m1: number;
  /** with the liquid, kg */
  m2: number;
}

/** s_l from one pair of tangent times (any time unit: only t_l/t_w enters). */
export function liquidSpecificHeat(
  masses: CoolMasses,
  tW: number,
  tL: number,
  sC = 385,
  sW = 4200,
): number | null {
  const { m, m1, m2 } = masses;
  if (!(m2 > m) || !(m1 > m) || !(tW > 0) || !(tL > 0)) return null;
  return ((m * sC + (m1 - m) * sW) * (tL / tW) - m * sC) / (m2 - m);
}

/** the time a tangent of gradient `slope` (°C/s, negative) takes from θ₁ down to θ₂ */
export function tangentTime(slope: number, theta1: number, theta2: number): number | null {
  if (!(slope < 0) || !(theta1 > theta2)) return null;
  return (theta1 - theta2) / -slope;
}

/**
 * Where a cooling curve passes θ and its gradient there, from the readings near it: a
 * least-squares quadratic through the `window` readings closest to the crossing. Given the room
 * temperature θ_R, the quadratic is fitted to ln(θ − θ_R), which is nearly straight for Newton
 * cooling, so the gradient is not biased by the curve's bend. Null when θ is outside the
 * readings or too near their ends for a fair fit.
 */
export function curveAt(
  points: readonly CoolPoint[],
  theta: number,
  opts: { room?: number; window?: number } = {},
): { t: number; slope: number } | null {
  const window = opts.window ?? 9;
  const room = opts.room;
  if (room !== undefined && !(theta > room + 1)) return null;
  const n = points.length;
  if (n < 5) return null;
  let k = -1;
  for (let i = 0; i + 1 < n; i++) {
    if (points[i]!.temp >= theta && points[i + 1]!.temp < theta) {
      k = i;
      break;
    }
  }
  if (k < 0) return null;
  const a = points[k]!;
  const b = points[k + 1]!;
  const t0 = a.t + ((a.temp - theta) / (a.temp - b.temp)) * (b.t - a.t);
  const half = Math.floor(window / 2);
  const lo = Math.max(0, Math.min(n - window, k - half + 1));
  const hi = Math.min(n, lo + window);
  if (k - lo < 1 || hi - k < 3) return null;
  const pts = points.slice(lo, hi);
  const y = (temp: number) => (room === undefined ? temp : Math.log(Math.max(1e-6, temp - room)));
  const fit = quadratic(pts.map((p) => ({ x: p.t - t0, y: y(p.temp) })));
  if (!fit) return null;
  const [c0, c1, c2] = fit;
  // Newton from the linear estimate: c0 + c1·x + c2·x² = y(θ)
  const target = y(theta);
  let x = 0;
  for (let i = 0; i < 8; i++) {
    const f = c0 + c1 * x + c2 * x * x - target;
    const d = c1 + 2 * c2 * x;
    if (d === 0) break;
    x -= f / d;
  }
  const dy = c1 + 2 * c2 * x;
  // d/dt ln(θ − θ_R) = θ'/(θ − θ_R)
  return { t: t0 + x, slope: room === undefined ? dy : dy * (theta - room) };
}

/** least squares y = c₀ + c₁x + c₂x² (normal equations, Cramer's rule) */
function quadratic(pts: readonly { x: number; y: number }[]): [number, number, number] | null {
  if (pts.length < 3) return null;
  let s0 = 0,
    s1 = 0,
    s2 = 0,
    s3 = 0,
    s4 = 0,
    y0 = 0,
    y1 = 0,
    y2 = 0;
  for (const { x, y } of pts) {
    const x2 = x * x;
    s0 += 1;
    s1 += x;
    s2 += x2;
    s3 += x2 * x;
    s4 += x2 * x2;
    y0 += y;
    y1 += x * y;
    y2 += x2 * y;
  }
  type M9 = [number, number, number, number, number, number, number, number, number];
  const det3 = ([a, b, c, d, e, f, g, h, i]: M9) =>
    a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  const M: M9 = [s0, s1, s2, s1, s2, s3, s2, s3, s4];
  const d = det3(M);
  if (Math.abs(d) < 1e-12) return null;
  const col = (i: number) => {
    const c: M9 = [...M];
    c[i] = y0;
    c[i + 3] = y1;
    c[i + 6] = y2;
    return det3(c) / d;
  };
  return [col(0), col(1), col(2)];
}

/** The sheet's mean and its error: ΔS = mean |S̄ − Sᵢ| over the temperatures. */
export function meanSpecificHeat(values: readonly number[]): MeanDeviation | null {
  return meanDeviation(values);
}
