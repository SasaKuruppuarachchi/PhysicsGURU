/**
 * Angle arithmetic of the spectrometer sheets 21(i) and 21(ii): degrees and minutes, the vernier
 * reading (main scale + coinciding division × least count), the prism angle from two telescope
 * positions read on both verniers, minimum deviation and the refractive index. Pure functions.
 */
import { SPECTRO_PARAMS as P } from './spectroParams';

const RAD = Math.PI / 180;

/** Into [0, 360). */
export function wrap360(deg: number): number {
  const r = deg % 360;
  return r < 0 ? r + 360 : r;
}

/** Into (−180, 180]. */
export function wrap180(deg: number): number {
  const r = wrap360(deg);
  return r > 180 ? r - 360 : r;
}

/** Degrees to whole arc-minutes (rounded), and back. */
export const toMin = (deg: number) => deg * 60;
export const toDeg = (min: number) => min / 60;

/** An angle in minutes written as 60°22′ (rounded to the minute; negative with −). */
export function fmtDM(min: number, decimals = 0): string {
  const neg = min < 0;
  const f = 10 ** decimals;
  const total = Math.round(Math.abs(min) * f) / f;
  const d = Math.floor(total / 60 + 1e-9);
  const m = Math.round((total - d * 60) * f) / f;
  return `${neg ? '−' : ''}${d}°${m.toFixed(decimals)}′`;
}

/** What the vernier shows at a reading: the main-scale mark just before its zero, and the
 * vernier division that lines up with a main-scale mark. */
export interface VernierReading {
  /** the main-scale mark before the vernier's zero, degrees (a multiple of 0.5) */
  main: number;
  /** the coinciding vernier division, 0 … 29 */
  div: number;
  /** main + div × least count, arc-minutes, in [0, 21600) */
  totalMin: number;
}

export function vernierOf(readingDeg: number): VernierReading {
  const totalMin = Math.round(toMin(wrap360(readingDeg)) / P.leastCountMin) * P.leastCountMin;
  const t = totalMin % (360 * 60);
  const divMin = P.mainDivDeg * 60;
  const main = (Math.floor(t / divMin + 1e-9) * divMin) / 60;
  const div = Math.round((t - main * 60) / P.leastCountMin);
  return { main, div, totalMin: t };
}

/** The least count from the scale's numbers: one main division − one vernier division, minutes. */
export function leastCountMin(
  mainDivDeg = P.mainDivDeg,
  divs = P.vernierDivs,
  span = P.vernierSpan,
): number {
  return mainDivDeg * 60 - (span * mainDivDeg * 60) / divs;
}

/** The angle the telescope turned between two readings of one vernier, from `from` up to `to`,
 * minutes in [0, 21600): when the vernier passed 360°, 360° is added (sheet: 360° − θ₃ + θ₁). */
export function turnedMin(fromMin: number, toMin_: number): number {
  const d = (toMin_ - fromMin) % 21600;
  return d < 0 ? d + 21600 : d;
}

/** 21(i): θ′ (V₁) and θ″ (V₂) are each 2A; A = (θ′ + θ″)/4, minutes. */
export function prismAngleMin(thetaP: number, thetaPP: number): number {
  return (thetaP + thetaPP) / 4;
}

/** 21(ii): d_m = (d₁ + d₂)/2, minutes. */
export function meanMin(a: number, b: number): number {
  return (a + b) / 2;
}

/** n = sin((d_m + A)/2) / sin(A/2), with A and d_m in minutes. */
export function refractiveIndex(aMin: number, dmMin: number): number {
  return Math.sin(((aMin + dmMin) / 120) * RAD) / Math.sin((aMin / 120) * RAD);
}

/** Minimum deviation of a prism of angle A (degrees) and index n, degrees. */
export function minDeviationDeg(aDeg: number, n: number): number {
  return (2 * Math.asin(n * Math.sin((aDeg / 2) * RAD))) / RAD - aDeg;
}

/** The angle of incidence at minimum deviation, degrees. */
export function incidenceAtMinDeg(aDeg: number, n: number): number {
  return Math.asin(n * Math.sin((aDeg / 2) * RAD)) / RAD;
}

/** Deviation at an angle of incidence i (degrees), or null when the ray is totally reflected. */
export function deviationDeg(iDeg: number, aDeg: number, n: number): number | null {
  const r1 = Math.asin(Math.sin(iDeg * RAD) / n) / RAD;
  const s = n * Math.sin((aDeg - r1) * RAD);
  if (Math.abs(s) > 1) return null;
  return iDeg + Math.asin(s) / RAD - aDeg;
}

/** Δn from ΔA and Δd_m (minutes), by the partial derivatives of n(A, d_m). */
export function indexError(aMin: number, dmMin: number, dA: number, dDm: number): number {
  const h = 0.01;
  const dnA = (refractiveIndex(aMin + h, dmMin) - refractiveIndex(aMin - h, dmMin)) / (2 * h);
  const dnD = (refractiveIndex(aMin, dmMin + h) - refractiveIndex(aMin, dmMin - h)) / (2 * h);
  return Math.abs(dnA) * dA + Math.abs(dnD) * dDm;
}
