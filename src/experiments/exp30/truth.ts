/** What the instruments truly show right now (shared by the 3D binder and the reading checks). */
import { readThermometer } from '../../sim/instruments';
import { DEW_THERMOMETER } from '../../sim/dewProcedure';
import type { DewLab } from '../../sim/dewLab';

export const SPEC = DEW_THERMOMETER;
/** Distance from the thread top to the eye in the reading view, m. */
export const READ_DISTANCE = 0.045;

/** The bulb is in the water, or in the room air. */
export function thermoTemp(lab: DewLab, thermoIn: boolean): number {
  return thermoIn && lab.state.waterMass > 0 ? lab.state.waterTemp : lab.roomTemp();
}

/** Reading a careful student would take (eye level). */
export function trueReading(lab: DewLab, thermoIn: boolean): number {
  return readThermometer(SPEC, thermoTemp(lab, thermoIn));
}

export function eyeAngleDeg(eyeOffset: number): number {
  return (Math.atan2(eyeOffset, READ_DISTANCE) * 180) / Math.PI;
}

/** Within one division of the eye-level reading. */
export function thermoReadingOk(value: number, truth: number): boolean {
  return Math.abs(value - truth) <= SPEC.division + 1e-9;
}
