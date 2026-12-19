/**
 * Calculation for the latent heat of fusion of ice, as on the teacher's sheet 28:
 *
 *   m₁·S_c·(θ₁ − θ₂) + (m₂ − m₁)·S_w·(θ₁ − θ₂) = (m₃ − m₂)·L + (m₃ − m₂)·S_w·θ₂
 *
 * (heat lost by the calorimeter and water = heat to melt the ice + heat to warm the melt water
 * from 0 °C to θ₂; the ice is taken to be at 0 °C). Masses in grams, as the student records them.
 *
 * Error: either the sheet's propagation formula for one trial,
 *   ΔL/L = Δm/m₁ + 4Δθ/(θ₁ − θ₂) + 2Δm/(m₂ − m₁) + 4Δm/(m₃ − m₂) + Δθ/θ₂
 * or, over repeated trials, the mean deviation (src/sim/trials.ts; the sheet's last page).
 */
import { BALANCE_RESOLUTION_G, CALORIMETER_THERMOMETER } from './instruments';

export interface IceReadings {
  /** g */
  m1: number;
  m2: number;
  m3: number;
  /** °C */
  theta1: number;
  theta2: number;
}

export interface IceConstants {
  Sw: number;
  Sc: number;
}

export interface IceSteps {
  /** water added, m₂ − m₁, g */
  waterMass: number;
  /** ice melted, m₃ − m₂, g */
  iceMass: number;
  /** fall in temperature θ₁ − θ₂, °C */
  fall: number;
  /** heat lost by the calorimeter and the water, J */
  heatLost: number;
  /** J/kg */
  L: number;
}

export function computeL(r: IceReadings, c: IceConstants): IceSteps {
  const waterMass = r.m2 - r.m1;
  const iceMass = r.m3 - r.m2;
  const fall = r.theta1 - r.theta2;
  const heatLost = ((r.m1 * c.Sc + waterMass * c.Sw) / 1000) * fall;
  const L = (heatLost - (iceMass / 1000) * c.Sw * r.theta2) / (iceMass / 1000);
  return { waterMass, iceMass, fall, heatLost, L };
}

export interface IceUncertainties {
  /** balance, g [sheet: 0.01 g] */
  dm: number;
  /** thermometer, °C [sheet: 0.1 °C] */
  dTheta: number;
}

export const ICE_UNCERTAINTIES: IceUncertainties = {
  dm: BALANCE_RESOLUTION_G,
  dTheta: CALORIMETER_THERMOMETER.division,
};

/** The sheet's formula, literally. */
export function errorSheetL(
  r: IceReadings,
  L: number,
  u: IceUncertainties = ICE_UNCERTAINTIES,
): { relative: number; dL: number; terms: { key: string; value: number }[] } {
  const terms = [
    { key: 'dm_m1', value: u.dm / r.m1 },
    { key: '4dth_fall', value: (4 * u.dTheta) / (r.theta1 - r.theta2) },
    { key: '2dm_water', value: (2 * u.dm) / (r.m2 - r.m1) },
    { key: '4dm_ice', value: (4 * u.dm) / (r.m3 - r.m2) },
    { key: 'dth_theta2', value: u.dTheta / r.theta2 },
  ];
  const relative = terms.reduce((a, b) => a + b.value, 0);
  return { relative, dL: relative * L, terms };
}
