import { EyeStrip } from '../../ui/EyeStrip';
import { useRun } from './run';
import { useGame } from './game';
import { useExpT } from './i18n';

/** Max eye offset in the reading view, m (≈ ±30° at the reading distance). */
export const EYE_RANGE = 0.028;

/**
 * Controls for the zoomed thermometer view: help line, close, and the eye strip (shared
 * src/ui/EyeStrip.tsx) that moves the eye up/down; the angle is recorded with each reading.
 */
export function ReadingOverlay() {
  const et = useExpT();
  const zoom = useRun((s) => s.zoom);
  const eye = useRun((s) => s.eyeOffset);
  const set = useRun((s) => s.set);
  const reading = useGame((s) => s.reading !== null);
  if (!zoom) return null;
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
      <EyeStrip
        value={eye}
        range={EYE_RANGE}
        step={0.002}
        onChange={(v) => set({ eyeOffset: v })}
        label={et('zoom.eye')}
      />
    </div>
  );
}
