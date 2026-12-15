/**
 * Lab environment: boiling point with altitude, room temperature.
 * Pure TypeScript — no React, no three.js.
 */

/** Boiling point lapse rate: about 1 °C per 300 m (good enough below ~2500 m). */
export const BOILING_LAPSE_M_PER_C = 300;

/** Steam temperature (°C) at a given altitude in metres. */
export function steamTemperature(altitudeM: number): number {
  const a = Math.max(0, Math.min(altitudeM, 3000));
  return 100 - a / BOILING_LAPSE_M_PER_C;
}

/** Default classroom temperature in Sri Lanka (°C). */
export const DEFAULT_ROOM_TEMPERATURE = 29;
