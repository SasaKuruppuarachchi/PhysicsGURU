/** Writing the third hint: a relation with the student's own numbers in it, left to work out. */

/** A number as the notebook writes it (four figures unless told otherwise); "?" when missing. */
export function num(v: number | null | undefined, figures = 4): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '?';
  const s = Number(v.toPrecision(figures));
  const text = Math.abs(s) < 1e-4 && s !== 0 ? s.toFixed(9).replace(/0+$/, '') : String(s);
  return text.replace('-', '−');
}

/** The same, in brackets when it is negative. */
export const par = (v: number | null | undefined, figures = 4): string =>
  v !== null && v !== undefined && v < 0 ? `(${num(v, figures)})` : num(v, figures);

interface Point {
  x: number;
  y: number;
}

/** G = (y₂ − y₁)/(x₂ − x₁) */
export const gradientOf = (p1: Point | null, p2: Point | null): string =>
  `(${num(p2?.y)} − ${par(p1?.y)}) ÷ (${num(p2?.x)} − ${par(p1?.x)}) = ?`;

/** C = y₁ − G·x₁ */
export const interceptOf = (p1: Point | null, G: number | undefined): string =>
  `${num(p1?.y)} − ${par(G)} × ${par(p1?.x)} = ?`;

/** (a + b + …) ÷ n */
export const meanOf = (xs: readonly (number | null | undefined)[], figures = 5): string =>
  `(${xs.map((x) => num(x, figures)).join(' + ')}) ÷ ${xs.length} = ?`;

/** (|m − a| + |m − b| + …) ÷ n */
export const spreadOf = (
  m: number | undefined,
  xs: readonly (number | null | undefined)[],
  figures = 5,
): string =>
  `(${xs.map((x) => `|${num(m, figures)} − ${num(x, figures)}|`).join(' + ')}) ÷ ${xs.length} = ?`;
