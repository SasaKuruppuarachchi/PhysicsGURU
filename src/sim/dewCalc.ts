/**
 * Sheet 30's calculation: the dew point T = (T₁ + T₂)/2, the room θ = (θ₁ + θ₂)/2, the relative
 * humidity R_H = P_d/P_s × 100 % from the vapour-pressure table, and its error from the bounds:
 *   ΔT = (ΔT₁/T₁ + ΔT₂/T₂)·T,   Δθ = (Δθ₁/θ₁ + Δθ₂/θ₂)·θ   (each Δ = the thermometer's 0.5 °C)
 *   R_H1 from (T + ΔT, θ + Δθ), R_H2 from (T − ΔT, θ − Δθ)   [the sheet's pairing]
 *   ΔR_H = (|R_H − R_H1| + |R_H − R_H2|)/2
 * `pairing: 'extreme'` pairs the upper dew point with the lower room temperature instead (the
 * largest change; an open question for the teacher). With several trials, T₁ and T₂ are means.
 * Pure TypeScript.
 */
import { svpTable } from './vapour';

export type RhPairing = 'sheet' | 'extreme';

export interface DewInputs {
  /** dew film clears (warming), appears (cooling), °C (means over trials) */
  T1: number;
  T2: number;
  /** room before and after, °C */
  theta1: number;
  theta2: number;
}

export interface DewResult {
  T: number;
  theta: number;
  dT: number;
  dTheta: number;
  Pd: number;
  Ps: number;
  RH: number;
  PdHi: number;
  PsHi: number;
  RH1: number;
  PdLo: number;
  PsLo: number;
  RH2: number;
  dRH: number;
}

/** The thermometer's error on each reading, °C [sheet: 0.5 °C]. */
export const DEW_READING_ERROR = 0.5;

export function computeRH(
  x: DewInputs,
  pairing: RhPairing = 'sheet',
  e = DEW_READING_ERROR,
): DewResult {
  const T = (x.T1 + x.T2) / 2;
  const theta = (x.theta1 + x.theta2) / 2;
  const dT = (e / x.T1 + e / x.T2) * T;
  const dTheta = (e / x.theta1 + e / x.theta2) * theta;
  const Pd = svpTable(T);
  const Ps = svpTable(theta);
  const RH = (Pd / Ps) * 100;
  const s = pairing === 'sheet' ? 1 : -1;
  const PdHi = svpTable(T + dT);
  const PsHi = svpTable(theta + s * dTheta);
  const RH1 = (PdHi / PsHi) * 100;
  const PdLo = svpTable(T - dT);
  const PsLo = svpTable(theta - s * dTheta);
  const RH2 = (PdLo / PsLo) * 100;
  const dRH = (Math.abs(RH - RH1) + Math.abs(RH - RH2)) / 2;
  return { T, theta, dT, dTheta, Pd, Ps, RH, PdHi, PsHi, RH1, PdLo, PsLo, RH2, dRH };
}
