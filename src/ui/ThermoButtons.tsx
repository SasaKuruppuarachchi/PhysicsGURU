import { useLab } from '../engine/lab';

/** The pulsing "read the thermometer now" button. */
export function ThermoReadingButton({ label, onRead }: { label: string; onRead: () => void }) {
  return (
    <button className="btn primary big pulse" data-testid="read-thermo" onClick={onRead}>
      🌡 {label}
    </button>
  );
}

/**
 * "Look at the thermometer" at any time (not only when a reading is due), plus — in practice
 * mode only, when `approx` is given — an approximate live value in whole degrees. The exact
 * reading must still be read off the scale (it is scored to one division).
 */
export function ThermoLook({
  id,
  looking,
  onToggle,
  approx,
}: {
  /** test id suffix, e.g. 'calorimeter' */
  id: string;
  looking: boolean;
  onToggle: () => void;
  approx: number | null;
}) {
  const et = useLab().useExpT();
  return (
    <div className="row thermo-look">
      <button
        className={'btn small' + (looking ? ' active' : '')}
        data-testid={`look-${id}`}
        aria-pressed={looking}
        onClick={onToggle}
      >
        🔍 {looking ? et('look.close') : et('look.open')}
      </button>
      {approx !== null && (
        <output className="thermo-approx" data-testid={`approx-${id}`}>
          {et('look.approx', { t: Math.round(approx) })}
        </output>
      )}
    </div>
  );
}
