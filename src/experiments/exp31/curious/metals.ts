/** Thermal conductivity, W m⁻¹ K⁻¹, and electrical conductivity, 10⁷ Ω⁻¹ m⁻¹, at 20 °C (HyperPhysics
 * tables, after Young, University Physics, and Giancoli). */
export const METALS = [
  { id: 'silver', k: 406, sigma: 6.29 },
  { id: 'copper', k: 385, sigma: 5.95 },
  { id: 'aluminium', k: 205, sigma: 3.77 },
  { id: 'iron', k: 79.5, sigma: 1.03 },
  { id: 'lead', k: 34.7, sigma: 0.45 },
] as const;
