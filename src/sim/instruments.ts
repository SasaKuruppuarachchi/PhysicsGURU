/**
 * Instruments: thermometers (division quantisation + parallax), four-beam balance, stopwatch.
 * Pure TypeScript.
 */

import { PARAMS } from './params';

export interface ThermometerSpec {
  id: 'steam' | 'calorimeter' | 'cooling';
  min: number;
  max: number;
  /** smallest scale division, °C */
  division: number;
  /** scale length per °C, mm (sets how big parallax is) */
  mmPerDegree: number;
  /** distance between the mercury thread and the scale marks, mm */
  scaleGapMm: number;
}

/** [brief] 0–100 °C with 0.5 °C divisions; 0–50 °C with 0.1 °C divisions. Geometry [estimated]. */
export const STEAM_THERMOMETER: ThermometerSpec = {
  id: 'steam',
  min: 0,
  max: 110,
  division: 0.5,
  mmPerDegree: 2.4,
  scaleGapMm: 1.5,
};
export const CALORIMETER_THERMOMETER: ThermometerSpec = {
  id: 'calorimeter',
  min: 0,
  max: 50,
  division: 0.1,
  mmPerDegree: 6,
  scaleGapMm: 1.5,
};

/** [sheet 27] −10–110 °C with 0.2 °C divisions. Geometry [estimated: a 30 cm thermometer]. */
export const COOLING_THERMOMETER: ThermometerSpec = {
  id: 'cooling',
  min: -10,
  max: 110,
  division: 0.2,
  mmPerDegree: 2.4,
  scaleGapMm: 1.5,
};

export function roundTo(x: number, step: number): number {
  const r = Math.round(x / step) * step;
  // avoid 36.300000000000004
  const decimals = Math.max(0, Math.ceil(-Math.log10(step) - 1e-9));
  return Number(r.toFixed(decimals));
}

/**
 * Parallax shift of the reading, °C. `eyeAngleDeg` is the angle of the line of sight above the
 * horizontal through the top of the thread (positive = eye above). Looking from above projects the
 * thread top onto a lower scale mark, so the reading is too low.
 */
export function parallaxShift(spec: ThermometerSpec, eyeAngleDeg: number): number {
  const mm = spec.scaleGapMm * Math.tan((eyeAngleDeg * Math.PI) / 180);
  return -mm / spec.mmPerDegree;
}

/** What a careful student reads: nearest division after any parallax shift, clamped to the scale. */
export function readThermometer(spec: ThermometerSpec, trueTemp: number, eyeAngleDeg = 0): number {
  const apparent = trueTemp + parallaxShift(spec, eyeAngleDeg);
  return roundTo(Math.min(spec.max, Math.max(spec.min, apparent)), spec.division);
}

export function isParallaxAngle(eyeAngleDeg: number): boolean {
  return Math.abs(eyeAngleDeg) > PARAMS.parallaxTagDeg;
}

/** Length of the liquid thread above the scale's zero, as a 0..1 fraction (for rendering). */
export function threadFraction(spec: ThermometerSpec, trueTemp: number): number {
  return Math.min(1, Math.max(0, (trueTemp - spec.min) / (spec.max - spec.min)));
}

// ---------------- four-beam balance ----------------

export interface Beam {
  /** grams per notch */
  step: number;
  /** number of positions including 0 */
  positions: number;
}

/** [estimated] four-beam balance, 0.01 g resolution, 799.99 g capacity. */
export const FOUR_BEAM: readonly Beam[] = [
  { step: 100, positions: 8 }, // 0–700 g
  { step: 10, positions: 10 }, // 0–90 g
  { step: 1, positions: 10 }, // 0–9 g
  { step: 0.01, positions: 100 }, // 0.00–0.99 g
];
export const BALANCE_RESOLUTION_G = 0.01;

/** Rider positions (notch index per beam) → reading in grams. */
export function riderSum(riders: readonly number[], beams: readonly Beam[] = FOUR_BEAM): number {
  let g = 0;
  beams.forEach((b, i) => (g += (riders[i] ?? 0) * b.step));
  return roundTo(g, BALANCE_RESOLUTION_G);
}

/** Pointer deflection −1..1 (positive = pan side heavy, riders too light). */
export function balancePointer(trueMassG: number, readingG: number): number {
  const diff = trueMassG - readingG;
  return Math.max(-1, Math.min(1, diff / 0.05));
}

export function isBalanced(trueMassG: number, readingG: number): boolean {
  return Math.abs(trueMassG - readingG) <= BALANCE_RESOLUTION_G / 2 + 1e-9;
}

/** Rider positions that balance a mass exactly (debug auto-fill, tests). */
export function ridersFor(massG: number, beams: readonly Beam[] = FOUR_BEAM): number[] {
  let rest = Math.round(massG / BALANCE_RESOLUTION_G); // in 0.01 g units
  return beams.map((b) => {
    const unit = Math.round(b.step / BALANCE_RESOLUTION_G);
    const n = Math.min(b.positions - 1, Math.floor(rest / unit));
    rest -= n * unit;
    return n;
  });
}

// ---------------- stopwatch ----------------

export interface Stopwatch {
  startedAt: number | null;
  stoppedAt: number | null;
}

export function stopwatchElapsed(sw: Stopwatch, now: number): number {
  if (sw.startedAt === null) return 0;
  return (sw.stoppedAt ?? now) - sw.startedAt;
}
