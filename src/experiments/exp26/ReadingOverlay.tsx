import { EyeReadingOverlay } from '../../ui/EyeReadingOverlay';
import { useRun } from './run';
import { useGame } from './game';

/** Max eye offset in the reading view, m (≈ ±30° at the reading distance). */
export const EYE_RANGE = 0.028;

/** The zoomed thermometer view's controls (shared src/ui/EyeReadingOverlay.tsx). */
export function ReadingOverlay() {
  const zoom = useRun((s) => s.zoom);
  const eye = useRun((s) => s.eyeOffset);
  const set = useRun((s) => s.set);
  const reading = useGame((s) => s.reading !== null);
  if (!zoom) return null;
  return (
    <EyeReadingOverlay
      eye={eye}
      range={EYE_RANGE}
      onEye={(v) => set({ eyeOffset: v })}
      onClose={reading ? null : () => set({ zoom: null })}
    />
  );
}
