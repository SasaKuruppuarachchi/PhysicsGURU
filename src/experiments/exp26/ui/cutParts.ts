import type { StageId } from '../content';

export type CutPart = 'heater' | 'calorimeter';

/** Steps in which seeing inside helps: the eye buttons appear only there. */
export const CUT_PARTS: Partial<Record<StageId, CutPart[]>> = {
  heat: ['heater'], // the pieces round the thermometer bulb in the steam-heated tube
  transfer: ['heater', 'calorimeter'], // the sample sliding down the chute into the water
  mix: ['calorimeter'], // the pieces in the water, the stirrer and the thermometer bulb
};
