/** Angles typed on the number pad in degrees and minutes (spectrometer, sheet 21). */

/** "60°22" (or "60", "60°") as arc-minutes; null when the minutes are 60 or more. */
export function parseAngle(v: string): number | null {
  const m = /^(-?)(\d+)(?:°(\d{0,2}))?$/.exec(v);
  if (!m) return null;
  const min = m[3] ? Number(m[3]) : 0;
  if (min >= 60) return null;
  const total = Number(m[2]) * 60 + min;
  return m[1] ? -total : total;
}

/** Arc-minutes as the pad's text, "60°22". */
export function angleText(min: number): string {
  const a = Math.round(Math.abs(min));
  return `${min < 0 ? '-' : ''}${Math.floor(a / 60)}°${a % 60}`;
}
