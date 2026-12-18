import { formatClock } from './controls';

/** The bench stopwatch as an on-screen dial: one turn of the hand per minute, plus digits. */
export function StopwatchHud({ elapsed, label }: { elapsed: number; label: string }) {
  const a = ((elapsed % 60) / 60) * 2 * Math.PI;
  return (
    <output className="hud-stopwatch" aria-label={label} data-testid="hud-stopwatch">
      <svg viewBox="-50 -50 100 100" width="72" height="72" aria-hidden="true">
        <circle r="47" className="sw-rim" />
        <circle r="42" className="sw-face" />
        {Array.from({ length: 60 }, (_, i) => {
          const q = (i / 60) * 2 * Math.PI;
          const r0 = i % 5 === 0 ? 33 : 37;
          return (
            <line
              key={i}
              x1={Math.sin(q) * r0}
              y1={-Math.cos(q) * r0}
              x2={Math.sin(q) * 41}
              y2={-Math.cos(q) * 41}
              className={i % 5 === 0 ? 'sw-tick major' : 'sw-tick'}
            />
          );
        })}
        <line x1="0" y1="6" x2={Math.sin(a) * 36} y2={-Math.cos(a) * 36} className="sw-hand" />
        <circle r="3.5" className="sw-hub" />
      </svg>
      <span className="sw-digits">{formatClock(elapsed)}</span>
    </output>
  );
}
