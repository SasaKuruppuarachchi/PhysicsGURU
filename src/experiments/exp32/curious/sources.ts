/**
 * Three things that drive a current: emf, V, and internal resistance, Ω.
 * - AA: 0.15 to 0.3 Ω fresh, 0.214 Ω in the worked example (Energizer, Battery Internal Resistance).
 * - Car: about 0.01 Ω for the battery, its cables and the motor together (PowerStream, from a thesis
 *   of Ohio State University).
 * - Eel: measured, not extrapolated: eel D of Catania 2017, 113 cm long, "an electromotive force of
 *   382 V and an internal resistance of 450 Ω", the longest of the four.
 */
export const SOURCES = [
  { id: 'aa', E: 1.5, r: 0.2 },
  { id: 'car', E: 12, r: 0.01 },
  { id: 'eel', E: 382, r: 450 },
] as const;

/**
 * A wet human arm, Ω, assumed in the same paper. Alone in the way of the table's eel it lets
 * 382 / (450 + 2000) = 0.16 A through. The paper also counts the water, and a slightly smaller eel
 * (316 V, 438 Ω): "roughly 0.09 A".
 */
export const ARM = 2000;
