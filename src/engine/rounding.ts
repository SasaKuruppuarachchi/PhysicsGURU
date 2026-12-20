/**
 * Is `v` the right value `want` rounded (or cut) to fewer figures? Used to say "you rounded too
 * far" only for that slip, never for a value that is simply wrong (teen tester round 5).
 */
export function roundedTooFar(v: number | undefined, want: number | undefined): boolean {
  if (v === undefined || want === undefined || !Number.isFinite(v) || !Number.isFinite(want))
    return false;
  const eps = 1e-9 * Math.max(1, Math.abs(want));
  for (let n = 1; n <= 4; n++) if (Math.abs(v - Number(want.toPrecision(n))) <= eps) return true;
  for (let k = 0; k <= 3; k++) {
    const f = 10 ** k;
    if (Math.abs(v - Math.trunc(want * f) / f) <= eps) return true;
  }
  return false;
}
