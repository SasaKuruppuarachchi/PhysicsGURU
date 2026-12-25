/** By how much R comes out wrong when l (cm) is read 1 mm wrong, %: R ∝ (100 − l)/l. */
export const PLACES = [10, 30, 50, 70, 90] as const;
export const errorOf = (l: number) => (100 * 100 * 0.1) / (l * (100 - l));
