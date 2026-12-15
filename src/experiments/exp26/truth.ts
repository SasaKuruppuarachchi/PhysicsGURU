/** What each instrument truly shows right now (shared by the 3D binder and the reading checks). */
import {
  CALORIMETER_THERMOMETER,
  STEAM_THERMOMETER,
  readThermometer,
  roundTo,
  type ThermometerSpec,
} from '../../sim/instruments';
import type { MixturesLab } from '../../sim/mixturesLab';

export type ThermoId = 'steam' | 'calorimeter';

export const THERMO_SPECS: Record<ThermoId, ThermometerSpec> = {
  steam: STEAM_THERMOMETER,
  calorimeter: CALORIMETER_THERMOMETER,
};

/** Distance from the thread top to the eye in the reading view, m. */
export const READ_DISTANCE: Record<ThermoId, number> = { steam: 0.05, calorimeter: 0.045 };

export function thermoTemp(lab: MixturesLab, which: ThermoId, calorimeterAtStand = true): number {
  const s = lab.state;
  if (which === 'steam')
    return s.sampleLocation === 'heater' ? s.sampleThermoTemp : s.heaterWaterTemp;
  return calorimeterAtStand && s.waterMass > 0 ? s.waterTemp : lab.hidden.roomTemp;
}

/** Reading a careful student would take (eye level). */
export function trueReading(lab: MixturesLab, which: ThermoId): number {
  return readThermometer(THERMO_SPECS[which], thermoTemp(lab, which));
}

export function eyeAngleDeg(eyeOffset: number, which: ThermoId): number {
  return (Math.atan2(eyeOffset, READ_DISTANCE[which]) * 180) / Math.PI;
}

export function trueMassG(kg: number): number {
  return roundTo(kg * 1000, 0.01);
}

/** A thermometer reading is right if within one division of the eye-level reading. */
export function thermoReadingOk(value: number, truth: number, which: ThermoId): boolean {
  return Math.abs(value - truth) <= THERMO_SPECS[which].division + 1e-9;
}

/** A mass reading is right if within the balance resolution of the true mass. */
export function massReadingOk(value: number, truth: number): boolean {
  return Math.abs(value - truth) <= 0.01 + 1e-9;
}
