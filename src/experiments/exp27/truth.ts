/** What the instruments truly show right now (shared by the 3D binder and the reading checks). */
import { COOLING_THERMOMETER, readThermometer, roundTo } from '../../sim/instruments';
import type { CoolLab } from '../../sim/coolLab';
import { CONFIG } from './content';

export const SPEC = COOLING_THERMOMETER;
/** Distance from the thread top to the eye in the reading view, m. */
export const READ_DISTANCE = 0.045;

/** The bulb is in the calorimeter (the middle of the contents), or in the room air. */
export function thermoTemp(lab: CoolLab, thermoIn: boolean): number {
  return thermoIn && lab.state.contents !== 'none' ? lab.thermometerTemp : lab.roomTemp;
}

/** Reading a careful student would take (eye level, nearest division). */
export function trueReading(lab: CoolLab, thermoIn: boolean): number {
  return readThermometer(SPEC, thermoTemp(lab, thermoIn));
}

export function eyeAngleDeg(eyeOffset: number): number {
  return (Math.atan2(eyeOffset, READ_DISTANCE) * 180) / Math.PI;
}

export function grams(kg: number): number {
  return roundTo(kg * 1000, 0.01);
}

/** Within one division of the eye-level reading. */
export function thermoReadingOk(value: number, truth: number): boolean {
  return Math.abs(value - truth) <= CONFIG.readTol + 1e-9;
}

/** Within the balance resolution of the true mass. */
export function massReadingOk(value: number, truth: number): boolean {
  return Math.abs(value - truth) <= 0.01 + 1e-9;
}
