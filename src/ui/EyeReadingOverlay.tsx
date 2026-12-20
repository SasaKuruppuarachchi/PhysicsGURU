import { useEffect, useState } from 'react';
import { EyeStrip } from './EyeStrip';
import { useLab } from '../engine/lab';

const HELP_MS = 6000;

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
  // the tip covers part of the scale: it goes by itself after a few seconds (ℹ️ brings it back)
  const [help, setHelp] = useState(true);
  useEffect(() => {
    if (!help) return;
    const id = window.setTimeout(() => setHelp(false), HELP_MS);
    return () => window.clearTimeout(id);
  }, [help]);
  return (
    <div className="reading-overlay">
      {help ? (
        <p className="reading-help">{et('zoom.eyeHelp')}</p>
      ) : (
        <button
          className="btn reading-help-again"
          aria-label={et('zoom.eyeHelp')}
          onClick={() => setHelp(true)}
        >
          ℹ️
        </button>
      )}
      {onClose && (
        <button className="btn reading-close" data-testid="look-close" onClick={onClose}>
          ✕ {et('look.close')}
        </button>
      )}
      <EyeStrip value={eye} range={range} step={0.002} onChange={onEye} label={et('zoom.eye')} />
    </div>
  );
}
