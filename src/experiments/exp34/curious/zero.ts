/** α of pure metals at 20 °C, per °C (OpenStax, University Physics 2, table 9.1). */
export const METALS = [
  { id: 'copper', alpha: 0.0039 },
  { id: 'silver', alpha: 0.0038 },
  { id: 'platinum', alpha: 0.0039 },
  { id: 'gold', alpha: 0.0034 },
] as const;
/** where the straight line R = R₂₀(1 + α(θ − 20)) reaches zero, °C */
export const zeroAt = (alpha: number) => 20 - 1 / alpha;
