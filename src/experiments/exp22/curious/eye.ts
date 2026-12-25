/** The eye as one thin lens in front of the retina, and glasses for a short-sighted eye. */

/** from the lens of this simple eye to the retina, mm */
export const RETINA_MM = 17;
/** what the eye looks at and how far away it is, mm */
export const LOOKS = [
  { id: 'tree', mm: Infinity },
  { id: 'friend', mm: 2000 },
  { id: 'phone', mm: 400 },
  { id: 'finger', mm: 250 },
] as const;
/** the f that puts a sharp image on the retina, mm (1/f = 1/u + 1/v, sizes only) */
export const eyeF = (mm: number): number => 1 / (1 / mm + 1 / RETINA_MM);

/** how far four short-sighted friends see sharply, m */
export const FRIENDS = [2, 1, 0.5, 0.25] as const;
