/**
 * Calculation for the latent heat of vaporisation of water, as on the teacher's sheet 29:
 *
 *   (m₃ − m₂)·L + (m₃ − m₂)·S_w·(100 − θ₂) = [m₁·S_c + (m₂ − m₁)·S_w]·(θ₂ − θ₁)
 *
 * (heat given up by the steam condensing and by its water cooling from 100 °C to θ₂ = heat
 * taken by the calorimeter with its stirrer and the water). Masses in grams, as recorded.
 *
 * Error: the sheet's propagation formula for one trial,
 *   ΔL/L = Δm₁/m₁ + 2Δθ/(θ₂ − θ₁) + 2Δm/(m₂ − m₁) + 4Δm/(m₃ − m₂) + Δθ/(100 − θ₂)
 * or, over repeated trials, the mean deviation (src/sim/trials.ts; the sheet's last page).
 */
import { BALANCE_RESOLUTION_G, CALORIMETER_THERMOMETER } from './instruments';

export interface SteamReadings {
  /** g */
  m1: number;
  m2: number;
  m3: number;
  /** °C */
  theta1: number;
  theta2: number;
}

export interface SteamConstants {
  Sw: number;
  Sc: number;
  /** steam temperature, °C [sheet: 100] */
  steam: number;
}

export interface SteamSteps {
  /** water, m₂ − m₁, g */
  waterMass: number;
  /** steam condensed, m₃ − m₂, g */
  steamMass: number;
  /** rise θ₂ − θ₁, °C */
  rise: number;
  /** heat taken by the calorimeter and the water, J */
  heatGained: number;
  /** heat from the condensed water cooling to θ₂, J */
  heatWater: number;
  /** J/kg */
  L: number;
}

export function computeSteamL(r: SteamReadings, c: SteamConstants): SteamSteps {
  const waterMass = r.m2 - r.m1;
  const steamMass = r.m3 - r.m2;
  const rise = r.theta2 - r.theta1;
  const heatGained = ((r.m1 * c.Sc + waterMass * c.Sw) / 1000) * rise;
  const heatWater = (steamMass / 1000) * c.Sw * (c.steam - r.theta2);
  const L = (heatGained - heatWater) / (steamMass / 1000);
  return { waterMass, steamMass, rise, heatGained, heatWater, L };
}

export const STEAM_UNCERTAINTIES = {
  /** balance, g [sheet: 0.01 g] */
  dm: BALANCE_RESOLUTION_G,
  /** thermometer, °C [sheet: 0.1 °C] */
  dTheta: CALORIMETER_THERMOMETER.division,
};

/** The sheet's formula, literally. */
export function errorSheetSteamL(
  r: SteamReadings,
  L: number,
  steam = 100,
  u = STEAM_UNCERTAINTIES,
): { relative: number; dL: number; terms: { key: string; value: number }[] } {
  const terms = [
    { key: 'dm_m1', value: u.dm / r.m1 },
    { key: '2dth_rise', value: (2 * u.dTheta) / (r.theta2 - r.theta1) },
    { key: '2dm_water', value: (2 * u.dm) / (r.m2 - r.m1) },
    { key: '4dm_steam', value: (4 * u.dm) / (r.m3 - r.m2) },
    { key: 'dth_100', value: u.dTheta / (steam - r.theta2) },
  ];
  const relative = terms.reduce((a, b) => a + b.value, 0);
  return { relative, dL: relative * L, terms };
}
