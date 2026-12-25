/** A cell like the one in the practical, and the power it gives to R, W. */
export const CELL = { E: 1.5, r: 2 };
export const LOADS = [0.5, 1, 2, 4, 8] as const;
export const current = (R: number) => CELL.E / (R + CELL.r);
export const power = (R: number) => current(R) ** 2 * R;
