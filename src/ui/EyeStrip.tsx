import { useRef } from 'react';

export interface EyeStripProps {
  /** eye offset from the level position, in the same unit as `range` */
  value: number;
  /** maximum offset either way */
  range: number;
  /** offset per button press or arrow key */
  step: number;
  onChange: (v: number) => void;
  /** accessible name of the slider and its buttons */
  label: string;
}

/**
 * Drag strip with ▲/▼ buttons that moves the student's eye in a zoomed reading view. Parallax is
 * real in the 3D view; the experiment records the offset with each reading. The slider reports
 * the offset as −30…30 (≈ degrees at the reading distance).
 */
export function EyeStrip({ value, range, step, onChange, label }: EyeStripProps) {
  const drag = useRef<{ y: number; v: number } | null>(null);
  const clamp = (v: number) => Math.max(-range, Math.min(range, v));
  return (
    <div
      className="eye-strip"
      role="slider"
      aria-label={label}
      aria-valuemin={-30}
      aria-valuemax={30}
      aria-valuenow={Math.round((value / range) * 30)}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowUp') onChange(clamp(value + step));
        if (e.key === 'ArrowDown') onChange(clamp(value - step));
      }}
      onPointerDown={(e) => {
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        drag.current = { y: e.clientY, v: value };
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        const dy = (drag.current.y - e.clientY) / window.innerHeight;
        onChange(clamp(drag.current.v + dy * range * 3));
      }}
      onPointerUp={() => (drag.current = null)}
    >
      <button
        className="btn icon"
        aria-label={`${label} ▲`}
        onClick={() => onChange(clamp(value + step))}
      >
        ▲
      </button>
      <span className="eye-icon" aria-hidden="true">
        👁
      </span>
      <button
        className="btn icon"
        aria-label={`${label} ▼`}
        onClick={() => onChange(clamp(value - step))}
      >
        ▼
      </button>
    </div>
  );
}
