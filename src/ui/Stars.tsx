/** 0–3 stars as filled/hollow glyphs (shape, not colour) with a spoken label. */
export function Stars({ n, label }: { n: number; label: string }) {
  return (
    <span className="stars" role="img" aria-label={label}>
      <span aria-hidden="true">
        {'★'.repeat(n)}
        <span className="stars-off">{'☆'.repeat(Math.max(0, 3 - n))}</span>
      </span>
    </span>
  );
}

/** S (and ΔS) for display: whole numbers from 100 up, else one decimal. */
export function fmtSig(x: number): string {
  return Math.abs(x) >= 100 ? x.toFixed(0) : x.toFixed(1);
}
