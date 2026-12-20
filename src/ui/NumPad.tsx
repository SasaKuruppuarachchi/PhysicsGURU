import { useEffect } from 'react';
import { useLabView } from '../engine/labView';
import { parseAngle } from './angle';

// 4 × 3: short enough that the value, every key and Confirm fit in the bottom sheet at once.
const KEYS = ['7', '8', '9', '⌫', '4', '5', '6', '.', '1', '2', '3', '0'] as const;
/** an angle in degrees and minutes: the decimal point's key types ° instead */
const ANGLE_KEYS = ['7', '8', '9', '⌫', '4', '5', '6', '°', '1', '2', '3', '0'] as const;

/**
 * Big-key numeric keypad (no OS keyboard popping up over the 3D view). Also accepts a physical
 * keyboard on PCs. Value is a string so "36." can be typed.
 */
export function NumPad(props: {
  label: string;
  unit: string;
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  submitLabel: string;
  deleteLabel: string;
  maxLength?: number;
  /** optional ✕ in the display row */
  onCancel?: () => void;
  cancelLabel?: string;
  /** a ± key in the display row (a value that may be negative: an intercept, 1/v) */
  signed?: boolean;
  signLabel?: string;
  /** degrees and minutes (the ° key in place of the point) */
  angle?: boolean;
}) {
  const { value, onChange, onSubmit } = props;
  const max = props.maxLength ?? 7;
  const press = (k: string) => {
    if (k === '±') return onChange(value.startsWith('-') ? value.slice(1) : '-' + value);
    if (k === '⌫') return onChange(value.slice(0, -1));
    if (k === '.' && value.includes('.')) return;
    if (k === '°' && (value.includes('°') || value === '' || value === '-')) return;
    // two digits of minutes at most
    if (props.angle && /°\d\d$/.test(value) && k !== '°') return;
    if (value.length >= max) return;
    const neg = value.startsWith('-') ? '-' : '';
    onChange(value.slice(neg.length) === '0' && k !== '.' ? neg + k : value + k);
  };
  // the stage sheet opens at least half way while a pad is open, so every key is in view
  useEffect(() => {
    useLabView.setState({ padOpen: true });
    return () => useLabView.setState({ padOpen: false });
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (props.angle && (e.key === '.' || e.key === ' ' || e.key === 'd')) press('°');
      else if (/^[0-9.]$/.test(e.key)) press(e.key);
      else if (e.key === '-' && props.signed) press('±');
      else if (e.key === 'Backspace') press('⌫');
      else if (e.key === 'Enter') onSubmit();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  return (
    <div className="numpad" data-testid="numpad">
      <div className="numpad-display" aria-live="polite">
        <span className="numpad-label">{props.label}</span>
        <output data-testid="numpad-value">
          {value ? value.replace('-', '−') : ' '}
          {props.angle && value.includes('°') && /\d$/.test(value) ? '′' : ''}
          <small> {props.unit}</small>
        </output>
        {props.signed && (
          <button
            className="btn small numpad-sign"
            data-testid="numpad-sign"
            onClick={() => press('±')}
            aria-label={props.signLabel ?? '±'}
            title={props.signLabel}
          >
            ±
          </button>
        )}
        {props.onCancel && (
          <button
            className="btn small icon numpad-cancel"
            onClick={props.onCancel}
            aria-label={props.cancelLabel}
            title={props.cancelLabel}
          >
            ✕
          </button>
        )}
      </div>
      <div className="numpad-keys">
        {(props.angle ? ANGLE_KEYS : KEYS).map((k) => (
          <button
            key={k}
            className="btn numpad-key"
            onClick={() => press(k)}
            aria-label={k === '⌫' ? props.deleteLabel : k}
          >
            {k}
          </button>
        ))}
      </div>
      <button
        className="btn primary big"
        data-testid="numpad-ok"
        onClick={onSubmit}
        disabled={
          !value || value === '-' || value === '-.' || (!!props.angle && parseAngle(value) === null)
        }
      >
        {props.submitLabel}
      </button>
    </div>
  );
}
