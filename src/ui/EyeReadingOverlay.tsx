import { EyeStrip } from './EyeStrip';
import { useLab } from '../engine/lab';

/**
 * Controls over the zoomed thermometer view: help line, close (unless a reading is pending), and
 * the eye strip that moves the eye up and down; the angle is recorded with each reading.
 */
export function EyeReadingOverlay({
  eye,
  range,
  onEye,
  onClose,
}: {
  /** eye offset from the thread top, m */
  eye: number;
  range: number;
  onEye: (v: number) => void;
  /** null while a reading is pending (the number pad closes the view) */
  onClose: (() => void) | null;
}) {
  const et = useLab().useExpT();
  return (
    <div className="reading-overlay">
      <p className="reading-help">{et('zoom.eyeHelp')}</p>
      {onClose && (
        <button className="btn reading-close" data-testid="look-close" onClick={onClose}>
          ✕ {et('look.close')}
        </button>
      )}
      <EyeStrip value={eye} range={range} step={0.002} onChange={onEye} label={et('zoom.eye')} />
    </div>
  );
}
