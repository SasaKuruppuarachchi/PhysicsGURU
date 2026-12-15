/**
 * Calculation as on the lab sheet: cooling correction (figure 26.2), the main equation, and the
 * error ΔS in two versions.
 *
 *   (m₃ − m₂)·S·(θ_s − θm) = [(m₂ − m₁)·S_w + m₁·S_c]·(θm − θR)
 *   θm = (θ₁ + θ₂)/2,  θ₁ = observed maximum, θ₂ = cooling line extrapolated back to t = 0.
 *
 * Masses here are in grams (as the student records them); the ratio makes units cancel.
 * θ_s is the sample's steady temperature (the sheet writes 100 °C and reuses the symbol θm for it).
 */

import { BALANCE_RESOLUTION_G } from './instruments';
import { CALORIMETER_THERMOMETER, STEAM_THERMOMETER } from './instruments';

export interface Readings {
  /** g */
  m1: number;
  m2: number;
  m3: number;
  /** °C */
  thetaR: number;
  thetaS: number;
  /** θ–t table: t in s from the stopwatch, θ in °C */
  table: readonly { t: number; theta: number }[];
}

export interface CoolingFit {
  slope: number;
  intercept: number;
}

/** Least-squares line through points (needs ≥ 2 distinct t). */
export function fitLine(points: readonly { t: number; theta: number }[]): CoolingFit | null {
  const n = points.length;
  if (n < 2) return null;
  let st = 0,
    sy = 0,
    stt = 0,
    sty = 0;
  for (const p of points) {
    st += p.t;
    sy += p.theta;
    stt += p.t * p.t;
    sty += p.t * p.theta;
  }
  const den = n * stt - st * st;
  if (Math.abs(den) < 1e-12) return null;
  const slope = (n * sty - st * sy) / den;
  const intercept = (sy - slope * st) / n;
  return { slope, intercept };
}

export function observedMax(table: Readings['table']): { t: number; theta: number } | null {
  let best: { t: number; theta: number } | null = null;
  for (const p of table) if (!best || p.theta > best.theta) best = p;
  return best;
}

/** θm with the sheet's cooling correction. */
export function correctedFinal(theta1: number, theta2: number): number {
  return (theta1 + theta2) / 2;
}

export interface Intermediates {
  /** mass of sample, g */
  sampleMass: number;
  /** mass of water, g */
  waterMass: number;
  /** fall in sample temperature θ_s − θm, °C */
  sampleFall: number;
  /** rise in water + calorimeter temperature θm − θR, °C */
  waterRise: number;
  /** heat capacity of calorimeter + water, J/K (with masses in g → divide by 1000) */
  heatCapacity: number;
  S: number;
}

export interface Constants {
  Sw: number;
  Sc: number;
}

export function computeS(r: Omit<Readings, 'table'>, thetaM: number, c: Constants): Intermediates {
  const sampleMass = r.m3 - r.m2;
  const waterMass = r.m2 - r.m1;
  const sampleFall = r.thetaS - thetaM;
  const waterRise = thetaM - r.thetaR;
  const heatCapacity = (waterMass * c.Sw + r.m1 * c.Sc) / 1000;
  const S = (heatCapacity * waterRise) / ((sampleMass / 1000) * sampleFall);
  return { sampleMass, waterMass, sampleFall, waterRise, heatCapacity, S };
}

// ---------------- error ΔS ----------------

/**
 * Which ΔS formula to teach. See docs/OPEN_QUESTIONS.md (Q1).
 *  - "sheet":     the lab sheet's formula, literally (with θ_s in place of the sheet's 100 °C).
 *  - "corrected": proper worst-case propagation of the instrument resolutions.
 * DEFAULT: "corrected".
 */
export type ErrorFormula = 'sheet' | 'corrected';
export const DEFAULT_ERROR_FORMULA: ErrorFormula = 'corrected';

export interface Uncertainties {
  /** balance, g [sheet: 0.01 g] */
  dm: number;
  /** calorimeter thermometer, °C [sheet: 0.1 °C] */
  dThetaCal: number;
  /** steam-side thermometer, °C [brief: 0.5 °C] */
  dThetaSteam: number;
}

export const DEFAULT_UNCERTAINTIES: Uncertainties = {
  dm: BALANCE_RESOLUTION_G,
  dThetaCal: CALORIMETER_THERMOMETER.division,
  dThetaSteam: STEAM_THERMOMETER.division,
};

export interface ErrorTerms {
  /** relative error ΔS/S */
  relative: number;
  dS: number;
  /** the individual relative terms, in the order a student writes them */
  terms: { key: string; value: number }[];
}

/**
 * Sheet formula:
 *   ΔS/S = Δm₂/m₂ + 2Δm₁/m₁ + Δm₃/(m₃−m₂) + Δm₂/(m₃−m₂) + Δθ/θm + Δθ/θR + Δθ/(θ_s−θm)
 * with Δθ = 0.1 °C for every temperature, as on the sheet.
 * (Known issues for the teacher: relative errors of differences are taken w.r.t. the absolute values,
 * and Δθ/θm, Δθ/θR use temperatures in °C instead of the differences.)
 */
export function errorSheet(
  r: Omit<Readings, 'table'>,
  thetaM: number,
  S: number,
  u = DEFAULT_UNCERTAINTIES,
): ErrorTerms {
  const dm = u.dm;
  const dth = u.dThetaCal;
  const M = r.m3 - r.m2;
  const terms = [
    { key: 'dm2_m2', value: dm / r.m2 },
    { key: '2dm1_m1', value: (2 * dm) / r.m1 },
    { key: 'dm3_M', value: dm / M },
    { key: 'dm2_M', value: dm / M },
    { key: 'dth_thetaM', value: dth / thetaM },
    { key: 'dth_thetaR', value: dth / r.thetaR },
    { key: 'dth_fall', value: dth / (r.thetaS - thetaM) },
  ];
  const relative = terms.reduce((a, b) => a + b.value, 0);
  return { relative, dS: relative * S, terms };
}

/**
 * Corrected (worst-case) propagation, factor by factor:
 *   S = C·R / (M·F),  C = W·S_w + m₁·S_c,  W = m₂ − m₁,  M = m₃ − m₂,  R = θm − θR,  F = θ_s − θm
 *   ΔS/S = ΔC/C + ΔR/R + ΔM/M + ΔF/F
 *   ΔW = ΔM = 2Δm,   ΔC = S_w·ΔW + S_c·Δm,   ΔR = 2Δθ_cal,   ΔF = Δθ_steam + Δθ_cal
 */
export function errorCorrected(
  r: Omit<Readings, 'table'>,
  thetaM: number,
  S: number,
  c: Constants,
  u = DEFAULT_UNCERTAINTIES,
): ErrorTerms {
  const W = r.m2 - r.m1;
  const M = r.m3 - r.m2;
  const C = W * c.Sw + r.m1 * c.Sc;
  const R = thetaM - r.thetaR;
  const F = r.thetaS - thetaM;
  const dC = c.Sw * 2 * u.dm + c.Sc * u.dm;
  const terms = [
    { key: 'dC_C', value: dC / C },
    { key: 'dR_R', value: (2 * u.dThetaCal) / R },
    { key: 'dM_M', value: (2 * u.dm) / M },
    { key: 'dF_F', value: (u.dThetaSteam + u.dThetaCal) / F },
  ];
  const relative = terms.reduce((a, b) => a + b.value, 0);
  return { relative, dS: relative * S, terms };
}

export function computeError(
  formula: ErrorFormula,
  r: Omit<Readings, 'table'>,
  thetaM: number,
  S: number,
  c: Constants,
  u = DEFAULT_UNCERTAINTIES,
): ErrorTerms {
  return formula === 'sheet' ? errorSheet(r, thetaM, S, u) : errorCorrected(r, thetaM, S, c, u);
}

// ---------------- calculation checker ----------------

export interface CheckStep {
  key: keyof Intermediates | 'dS';
  expected: number;
}

/** Is an entered value right? Relative 0.5 %, or within half the last displayed digit. */
export function isClose(entered: number, expected: number, relTol = 0.005, absTol = 0): boolean {
  if (!Number.isFinite(entered)) return false;
  const tol = Math.max(Math.abs(expected) * relTol, absTol);
  return Math.abs(entered - expected) <= tol + 1e-9;
}

/**
 * Check the student's entries against values computed from the student's OWN readings, in order;
 * return the index of the first wrong step (or -1 when all are right).
 */
export function firstWrongStep(
  steps: readonly CheckStep[],
  entered: Partial<Record<CheckStep['key'], number>>,
  tolerances: Partial<Record<CheckStep['key'], { rel?: number; abs?: number }>> = {},
): number {
  for (let i = 0; i < steps.length; i++) {
    const s = steps[i]!;
    const v = entered[s.key];
    const tol = tolerances[s.key] ?? {};
    if (v === undefined || !isClose(v, s.expected, tol.rel ?? 0.005, tol.abs ?? 0)) return i;
  }
  return -1;
}
