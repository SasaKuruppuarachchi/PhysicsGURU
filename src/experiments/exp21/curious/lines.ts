/**
 * Dark lines in sunlight and the bright lines of four elements, nm. The Sun: the Fraunhofer lines
 * from 400 to 700 nm that belong to it (not those made by the air of the Earth). The elements: the
 * strongest lines in the NIST Handbook of Basic Atomic Spectroscopic Data that lie in this range.
 */
export const RANGE = [400, 700] as const;
/** iron, left over when the four elements have been tried */
export const IRON = [438.4, 495.8, 527.0];
export const ELEMENTS = {
  hydrogen: [410.2, 434.0, 486.1, 656.3],
  sodium: [589.0, 589.6],
  neon: [585.2, 614.3, 640.2, 650.7],
  magnesium: [516.7, 517.3, 518.4],
} as const;
export type ElementId = keyof typeof ELEMENTS;
export const ELEMENT_IDS = Object.keys(ELEMENTS) as ElementId[];
export const SUN: readonly number[] = [
  ...ELEMENTS.hydrogen,
  ...ELEMENTS.sodium,
  ...ELEMENTS.magnesium,
  ...IRON,
];
/** how close two lines must be to be the same one, nm */
const SAME = 0.15;
export const inSun = (id: ElementId): boolean =>
  ELEMENTS[id].every((w) => SUN.some((s) => Math.abs(s - w) < SAME));

/** Roughly the colour of light of this wavelength, for a picture. */
export function colourOf(nm: number): string {
  const stops: [number, number, number, number][] = [
    [400, 96, 20, 190],
    [440, 40, 40, 255],
    [490, 0, 200, 235],
    [515, 20, 215, 60],
    [580, 255, 225, 0],
    [600, 255, 150, 0],
    [645, 245, 30, 10],
    [700, 130, 0, 0],
  ];
  const i = Math.max(
    1,
    stops.findIndex((s) => s[0] >= nm),
  );
  const [a, b] = [stops[i - 1]!, stops[i]!];
  const k = Math.min(1, Math.max(0, (nm - a[0]) / (b[0] - a[0])));
  const c = [1, 2, 3].map((j) => Math.round(a[j]! + (b[j]! - a[j]!) * k));
  return `rgb(${c.join(' ')})`;
}
