/** Standard electrode potentials, V (HyperPhysics table, 25 °C), from the lowest to the highest. */
export const METALS = [
  { id: 'Mg', V: -2.38 },
  { id: 'Zn', V: -0.76 },
  { id: 'Fe', V: -0.41 },
  { id: 'Cu', V: 0.34 },
  { id: 'Ag', V: 0.8 },
] as const;
export type MetalId = (typeof METALS)[number]['id'];

/** The emf of a cell of two metals, V: the lower one is −. */
export function pairOf(a: MetalId, b: MetalId) {
  const [minus, plus] = METALS.filter((m) => m.id === a || m.id === b);
  return { minus: minus!, plus: plus!, E: plus!.V - minus!.V };
}
