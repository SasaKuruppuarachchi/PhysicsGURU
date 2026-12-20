/** What the instruments truly show right now (shared by the 3D binder and the reading checks). */
import {
  CALORIMETER_THERMOMETER,
  STEAM_THERMOMETER,
  readThermometer,
  roundTo,
} from '../../sim/instruments';
import type { SteamLab } from '../../sim/steamLab';

export const SPEC = CALORIMETER_THERMOMETER;
/** the generator's thermometer (0–110 °C, 0.5 °C) */
export const GEN_SPEC = STEAM_THERMOMETER;
/** Distance from the thread top to the eye in the reading view, m. */
export const READ_DISTANCE = 0.045;

/** The bulb of the calorimeter's thermometer (the room's air while the calorimeter is empty). */
export function thermoTemp(lab: SteamLab): number {
  return lab.state.thermo;
}

/** Reading a careful student would take (eye level). */
export function trueReading(lab: SteamLab): number {
  return readThermometer(SPEC, thermoTemp(lab));
}

export function eyeAngleDeg(eyeOffset: number): number {
  return (Math.atan2(eyeOffset, READ_DISTANCE) * 180) / Math.PI;
}

export function grams(kg: number): number {
  return roundTo(kg * 1000, 0.01);
}

/** Within one division of the eye-level reading. */
export function thermoReadingOk(value: number, truth: number): boolean {
  return Math.abs(value - truth) <= SPEC.division + 1e-9;
}

/** Within the balance resolution of the true mass. */
export function massReadingOk(value: number, truth: number): boolean {
  return Math.abs(value - truth) <= 0.01 + 1e-9;
}
