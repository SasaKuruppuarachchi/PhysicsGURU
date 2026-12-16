import { useRef } from 'react';
import { useRun } from './run';
import { useGame } from './game';
import { useExpT } from './i18n';

/** Max eye offset in the reading view, m (≈ ±30° at the reading distance). */
export const EYE_RANGE = 0.028;

/**
 * Controls for the zoomed thermometer view: drag on the right strip (or use the buttons) to move
 * the eye up/down. Parallax is real in the 3D view, and the angle is recorded with each reading.
 */
export function ReadingOverlay() {
  const et = useExpT();
  const zoom = useRun((s) => s.zoom);
  const eye = useRun((s) => s.eyeOffset);
  const set = useRun((s) => s.set);
  const drag = useRef<{ y: number; eye: number } | null>(null);
  const reading = useGame((s) => s.reading !== null);
  if (!zoom) return null;
  const clamp = (v: number) => Math.max(-EYE_RANGE, Math.min(EYE_RANGE, v));
  return (
    <div className="reading-overlay">
      <p className="reading-help">{et('zoom.eyeHelp')}</p>
      {!reading && (
        <button
          className="btn reading-close"
          data-testid="look-close"
          onClick={() => set({ zoom: null })}
        >
          ✕ {et('look.close')}
        </button>
      )}
      <div
        className="eye-strip"
        role="slider"
        aria-label={et('zoom.eye')}
        aria-valuemin={-30}
        aria-valuemax={30}
        aria-valuenow={Math.round((eye / EYE_RANGE) * 30)}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp') set({ eyeOffset: clamp(eye + 0.002) });
          if (e.key === 'ArrowDown') set({ eyeOffset: clamp(eye - 0.002) });
        }}
        onPointerDown={(e) => {
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
          drag.current = { y: e.clientY, eye };
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const dy = (drag.current.y - e.clientY) / window.innerHeight;
          set({ eyeOffset: clamp(drag.current.eye + dy * EYE_RANGE * 3) });
        }}
        onPointerUp={() => (drag.current = null)}
      >
        <button
          className="btn icon"
          aria-label={et('zoom.eye')}
          onClick={() => set({ eyeOffset: clamp(eye + 0.002) })}
        >
          ▲
        </button>
        <span className="eye-icon" aria-hidden="true">
          👁
        </span>
        <button
          className="btn icon"
          aria-label={et('zoom.eye')}
          onClick={() => set({ eyeOffset: clamp(eye - 0.002) })}
        >
          ▼
        </button>
      </div>
    </div>
  );
}
