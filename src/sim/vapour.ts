/**
 * Saturated vapour pressure of water and the look-up table students use (sheet 30).
 * Buck (1996) over water: within 0.05 % of the steam tables between 0 and 50 °C [textbook].
 * The teacher's own table (Q18) can replace `svpTable` without touching the model: the model,
 * the dew point and the calculation all go through `svp` / `svpTable`.
 * Pure TypeScript.
 */

/** Saturated vapour pressure over water at `t` °C, kPa. */
export function svp(t: number): number {
  return 0.61121 * Math.exp((18.678 - t / 234.5) * (t / (257.14 + t)));
}

/** Temperature (°C) at which the saturated vapour pressure is `p` kPa (inverse of `svp`). */
export function svpInverse(p: number): number {
  let lo = -40;
  let hi = 60;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (svp(mid) < p) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** The table's step, °C, and its value precision, kPa (as printed: 3 decimals). */
export const TABLE_STEP = 0.1;
export const TABLE_DECIMALS = 3;
/** The printed range of the table, °C. */
export const TABLE_RANGE = { from: 10, to: 40 } as const;

/** Round a temperature to the table's step (as a student finds the nearest row). */
export function toTableTemp(t: number): number {
  return Math.round(t / TABLE_STEP + 1e-9) / Math.round(1 / TABLE_STEP);
}

/** The table's value at `t` (rounded to the table step), kPa, as printed. */
export function svpTable(t: number): number {
  const f = 10 ** TABLE_DECIMALS;
  return Math.round(svp(toTableTemp(t)) * f) / f;
}
