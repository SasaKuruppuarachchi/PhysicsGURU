/**
 * Calculation for Searle's method, as on the teacher's sheet 31:
 *
 *   k·A·(θ₁ − θ₂)/d = (m/t)·S_w·(θ₃ − θ₄),  A = π(D/2)²
 *   k = ((m₂ − m₁)/t)·S_w·((θ₃ − θ₄)/(θ₁ − θ₂))·4d/(πD²)
 *
 * D is the mean of four diameters; masses in grams and lengths in mm, as recorded.
 *
 * Error: the sheet's propagation formula for one occasion,
 *   Δk/k = 2Δm/(m₂ − m₁) + Δt/t + 2Δθ/(θ₃ − θ₄) + 2Δθ/(θ₁ − θ₂) + Δd/d + 2ΔD/D
 * or, over the four occasions, the mean deviation (src/sim/trials.ts; the sheet's last pages).
 */
import { BALANCE_RESOLUTION_G, STEAM_THERMOMETER } from './instruments';

export interface SearleReadings {
  /** g */
  m1: number;
  m2: number;
  /** s */
  t: number;
  /** °C */
  theta1: number;
  theta2: number;
  theta3: number;
  theta4: number;
}

export interface SearleSteps {
  /** water collected, g */
  water: number;
  /** flow, g/s */
  flow: number;
  /** J/s carried by the water */
  heatRate: number;
  /** W m⁻¹ K⁻¹ */
  k: number;
}

/** Mean of the four diameters, mm. */
export function meanDiameter(D: readonly number[]): number {
  return D.reduce((a, b) => a + b, 0) / D.length;
}

/** Cross-section from the mean diameter in mm, m². */
export function areaFromMm(Dmm: number): number {
  return Math.PI * (Dmm / 2000) ** 2;
}

export function computeSearleK(
  r: SearleReadings,
  Dmm: number,
  dMm: number,
  Sw: number,
): SearleSteps {
  const water = r.m2 - r.m1;
  const flow = water / r.t;
  const heatRate = (flow / 1000) * Sw * (r.theta3 - r.theta4);
  const k = (heatRate * (dMm / 1000)) / (areaFromMm(Dmm) * (r.theta1 - r.theta2));
  return { water, flow, heatRate, k };
}

export const SEARLE_UNCERTAINTIES = {
  /** balance, g [sheet: 0.01 g] */
  dm: BALANCE_RESOLUTION_G,
  /** stopwatch, s [sheet: 0.25 s] */
  dt: 0.25,
  /** thermometers, °C [sheet: 0.5 °C] */
  dTheta: STEAM_THERMOMETER.division,
  /** vernier callipers, mm [sheet: 0.05 mm]; d by the metre rule, mm [sheet: 1 mm] */
  dD: 0.05,
  dVernier: 0.05,
  dRule: 1,
};

/** The sheet's formula, literally (d by the metre rule, as the sheet's error section has it,
 * unless `dByVernier`). */
export function errorSheetSearleK(
  r: SearleReadings,
  Dmm: number,
  dMm: number,
  k: number,
  dByVernier = false,
  u = SEARLE_UNCERTAINTIES,
): { relative: number; dk: number; terms: { key: string; value: number }[] } {
  const terms = [
    { key: '2dm_water', value: (2 * u.dm) / (r.m2 - r.m1) },
    { key: 'dt_t', value: u.dt / r.t },
    { key: '2dth_water', value: (2 * u.dTheta) / (r.theta3 - r.theta4) },
    { key: '2dth_rod', value: (2 * u.dTheta) / (r.theta1 - r.theta2) },
    { key: 'dd_d', value: (dByVernier ? u.dVernier : u.dRule) / dMm },
    { key: '2dD_D', value: (2 * u.dD) / Dmm },
  ];
  const relative = terms.reduce((a, b) => a + b.value, 0);
  return { relative, dk: relative * k, terms };
}
