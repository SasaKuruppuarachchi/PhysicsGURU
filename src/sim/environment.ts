/**
 * Lab environment: boiling point with altitude, room temperature.
 * Pure TypeScript — no React, no three.js.
 */

import { svp, svpInverse } from './vapour';

/** Boiling point lapse rate: about 1 °C per 300 m (good enough below ~2500 m). */
export const BOILING_LAPSE_M_PER_C = 300;

/** Steam temperature (°C) at a given altitude in metres. */
export function steamTemperature(altitudeM: number): number {
  const a = Math.max(0, Math.min(altitudeM, 3000));
  return 100 - a / BOILING_LAPSE_M_PER_C;
}

/**
 * Dew point (°C) of air at `tempC` with relative humidity `rh` (0..1): the temperature whose
 * saturated vapour pressure equals the air's vapour pressure (src/sim/vapour.ts, one formula
 * for the whole app).
 */
export function dewPoint(tempC: number, rh: number): number {
  return svpInverse(Math.max(1e-6, Math.min(1, rh)) * svp(tempC));
}

/** Default classroom temperature in Sri Lanka (°C). */
export const DEFAULT_ROOM_TEMPERATURE = 29;
