import { STEAM_PARAMS } from '../../../sim/steamParams';

/** Mass of one mole of water, kg. */
export const MOLE_WATER = 0.018;
/** What it takes to part one mole of hydrogen bonds in water, J: about (Chaplin, arXiv 0706.1355;
 * estimates differ). */
export const MOLE_OF_BONDS = 23_000;

/** L of one mole of water, J, and the bonds it could break for each molecule. */
export const MOLE_L = STEAM_PARAMS.latentHeat * MOLE_WATER;
export const BONDS = MOLE_L / MOLE_OF_BONDS;
