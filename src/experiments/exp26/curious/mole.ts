import type { MaterialId } from '../../../sim/materials';

/** Mass of one mole, kg (standard atomic weights). */
export const MOLE: readonly { id: MaterialId; kg: number }[] = [
  { id: 'aluminium', kg: 0.02698 },
  { id: 'iron', kg: 0.05585 },
  { id: 'copper', kg: 0.06355 },
  { id: 'lead', kg: 0.2072 },
];
