import { useRef } from 'react';

/** ×1 / ×10 / ×30 time-speed selector. */
export function SpeedSelect<S extends number>(props: {
  label: string;
  value: S;
  options: readonly S[];
  onChange: (s: S) => void;
}) {
  return (
    <div className="speed" role="group" aria-label={props.label}>
      <span className="speed-label">⏩ {props.label}</span>
      {props.options.map((o) => (
        <button
          key={o}
          className={'btn small' + (o === props.value ? ' selected' : '')}
          aria-pressed={o === props.value}
          onClick={() => props.onChange(o)}
        >
          ×{o}
        </button>
      ))}
    </div>
  );
}

/** A button that reports press and release (hold-to-pour, hold-to-open, hold-to-stir). */
export function HoldButton(props: {
  children: React.ReactNode;
  onDown: () => void;
  onUp: (heldMs: number) => void;
  className?: string;
  disabled?: boolean;
  testId?: string;
}) {
  const start = useRef<number | null>(null);
  const up = () => {
    if (start.current === null) return;
    const held = performance.now() - start.current;
    start.current = null;
    props.onUp(held);
  };
  return (
    <button
      className={'btn hold ' + (props.className ?? '')}
      disabled={props.disabled}
      data-testid={props.testId}
      onPointerDown={(e) => {
        if (props.disabled) return;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        start.current = performance.now();
        props.onDown();
      }}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && start.current === null && !e.repeat) {
          start.current = performance.now();
          props.onDown();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') up();
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {props.children}
    </button>
  );
}

export function formatClock(seconds: number): string {
  // round to the tenth first, so 179.96 s reads 03:00.0 and never 02:60.0
  const s = Math.round(Math.max(0, seconds) * 10) / 10;
  const m = Math.floor(s / 60);
  const r = s - m * 60;
  return `${String(m).padStart(2, '0')}:${r.toFixed(1).padStart(4, '0')}`;
}
