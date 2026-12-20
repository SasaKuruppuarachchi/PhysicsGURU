/** What the instruments truly show right now (shared by the 3D binder and the reading checks). */
import { readThermometer, roundTo, STEAM_THERMOMETER } from '../../sim/instruments';
import type { SearleLab, ThermoId } from '../../sim/searleLab';
import { readRuleMm, readVernierMm } from '../../sim/searleProcedure';
import { SEARLE_PARAMS as P } from '../../sim/searleParams';

/** the four thermometers: 0–100 °C in 0.5 °C (sheet 31) */
export const SPEC = STEAM_THERMOMETER;

export function thermoShown(lab: SearleLab, id: ThermoId): number {
  return lab.state.thermo[id];
}

/** Reading a careful student would take. */
export function trueReading(lab: SearleLab, id: ThermoId): number {
  return readThermometer(SPEC, thermoShown(lab, id));
}

export function grams(kg: number): number {
  return roundTo(kg * 1000, 0.01);
}

/** The careful reading to the nearest division (0.5 °C): a division off is a misread (θ₁ − θ₂
 * is only about 10 °C, so 0.5 °C is 5 % of k: teen tester round 12). */
export function thermoReadingOk(value: number, truth: number): boolean {
  return Math.abs(value - truth) <= SPEC.division / 2 + 1e-9;
}

export function massReadingOk(value: number, truth: number): boolean {
  return Math.abs(value - truth) <= 0.01 + 1e-9;
}

/** D at place i, as the vernier reads it, mm. */
export function diameterTruth(lab: SearleLab, i: number): number {
  return readVernierMm(lab.hidden.diameters[i]!);
}

/** d with the chosen tool, mm. */
export function spacingTruth(lab: SearleLab, by: 'vernier' | 'rule'): number {
  return by === 'vernier'
    ? readVernierMm(lab.hidden.holeSpacing)
    : readRuleMm(lab.hidden.holeSpacing);
}

/** within the instrument's least count */
export function lengthReadingOk(value: number, truth: number, by: 'vernier' | 'rule'): boolean {
  return Math.abs(value - truth) <= (by === 'vernier' ? 0.05 : 1) + 1e-9;
}

/** The stopwatch as read, s (0.1 s display), and the sheet's Δt. */
export function stopwatchTruth(lab: SearleLab): number {
  return roundTo(lab.elapsed, 0.1);
}
export function timeReadingOk(value: number, truth: number): boolean {
  return Math.abs(value - truth) <= 0.25 + 1e-9;
}

/** a thermometer's trend, °C/s → rising / falling / steady (arrow and word: never colour alone). */
export function trendOf(perS: number): 'up' | 'down' | 'steady' {
  if (Math.abs(perS) < P.steadyRate) return 'steady';
  return perS > 0 ? 'up' : 'down';
}
