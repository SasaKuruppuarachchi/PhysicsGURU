import { useEffect, useState } from 'react';

/**
 * 0–3 stars as filled/hollow glyphs (shape, not colour) with a spoken label. With `delay` the
 * filled stars pop in one after another (CSS; reduced-motion users see them at once).
 */
export function Stars({ n, label, delay }: { n: number; label: string; delay?: number }) {
  return (
    <span className={'stars' + (delay !== undefined ? ' pop' : '')} role="img" aria-label={label}>
      <span aria-hidden="true">
        {[0, 1, 2].map((i) =>
          i < n ? (
            <span
              key={i}
              className="star"
              style={delay !== undefined ? { animationDelay: `${delay + i * 140}ms` } : undefined}
            >
              ★
            </span>
          ) : (
            <span key={i} className="stars-off">
              ☆
            </span>
          ),
        )}
      </span>
    </span>
  );
}

/** S (and ΔS) for display: whole numbers from 100 up, else one decimal. */
export function fmtSig(x: number): string {
  return Math.abs(x) >= 100 ? x.toFixed(0) : x.toFixed(1);
}

const reducedMotion = () =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Count up from 0 to `target` over `ms` (immediately with reduced motion). */
export function useCountUp(target: number, ms = 1200, startDelay = 0): number {
  const [v, setV] = useState(() => (reducedMotion() ? target : 0));
  useEffect(() => {
    if (reducedMotion()) return;
    let raf = 0;
    const t0 = performance.now() + startDelay;
    const step = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - t0) / ms));
      setV(Math.round(target * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms, startDelay]);
  return v;
}
