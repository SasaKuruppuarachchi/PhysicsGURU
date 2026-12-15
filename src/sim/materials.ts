/**
 * Sample materials (hidden from the student, randomised per attempt).
 *
 * Specific heat capacities: values given in the brief (standard textbook values, J kg⁻¹ K⁻¹).
 * Densities: textbook values (lead shot and glass beads as bulk material).
 * Mass ranges and heater time constants: ESTIMATED, chosen so that
 *  - the sample's heat capacity m·S is ~50–95 J/K, which gives a ~5–8 °C rise in the calorimeter
 *    (large enough to measure with a 0.1 °C thermometer), and
 *  - the sample fits in the calorimeter with the water 1–1.5 cm below the rim.
 * Lead is denser and has a small S, so its range is larger than the brief's example (60–150 g);
 * see docs/DECISIONS.md.
 */

export type MaterialId = 'copper' | 'aluminium' | 'brass' | 'iron' | 'lead' | 'glass';

export interface Material {
  id: MaterialId;
  /** specific heat capacity, J kg⁻¹ K⁻¹ */
  S: number;
  /** density, kg m⁻³ */
  density: number;
  /** sample mass range, kg (estimated) */
  massRange: readonly [number, number];
  /** heater time constant range τ_h, s (estimated; poor conductors heat more slowly) */
  tauHeater: readonly [number, number];
  /** mixing time constant while stirred, s (estimated). Small pieces: limited by the water film
   * around each piece, not by conduction inside it, so similar for all materials. */
  tauMix: number;
}

export const MATERIALS: Readonly<Record<MaterialId, Material>> = {
  copper: {
    id: 'copper',
    S: 385,
    density: 8960,
    massRange: [0.14, 0.24],
    tauHeater: [60, 80],
    tauMix: 20,
  },
  aluminium: {
    id: 'aluminium',
    S: 900,
    density: 2700,
    massRange: [0.07, 0.11],
    tauHeater: [65, 85],
    tauMix: 20,
  },
  brass: {
    id: 'brass',
    S: 380,
    density: 8500,
    massRange: [0.14, 0.24],
    tauHeater: [65, 90],
    tauMix: 21,
  },
  iron: {
    id: 'iron',
    S: 450,
    density: 7870,
    massRange: [0.12, 0.2],
    tauHeater: [70, 95],
    tauMix: 22,
  },
  lead: {
    id: 'lead',
    S: 128,
    density: 11340,
    massRange: [0.32, 0.48],
    tauHeater: [70, 95],
    tauMix: 22,
  },
  glass: {
    id: 'glass',
    S: 840,
    density: 2500,
    massRange: [0.07, 0.11],
    tauHeater: [95, 120],
    tauMix: 24,
  },
};

export const MATERIAL_IDS = Object.keys(MATERIALS) as MaterialId[];

/** Water and calorimeter (copper) constants from the lab sheet / brief. */
export const S_WATER = 4200;
export const S_COPPER_CALORIMETER = 385;
export const DENSITY_WATER = 1000;
/** latent heat of vaporisation of water near 30–40 °C, J/kg (textbook ≈ 2.41 MJ/kg) */
export const LATENT_HEAT_WATER = 2.41e6;
