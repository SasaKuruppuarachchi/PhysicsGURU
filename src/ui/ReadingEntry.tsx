import { useState } from 'react';
import { NumPad } from './NumPad';

export interface ReadingEntryProps {
  label: string;
  unit: string;
  submitLabel: string;
  deleteLabel: string;
  /** shown when the entry is empty or not a number */
  invalidMsg: string;
  /**
   * Called with the entered number. Return a message to show it and clear the entry (ask
   * again), or null when the reading is accepted.
   */
  onSubmit: (value: number) => string | null;
  onCancel?: () => void;
  cancelLabel?: string;
  /** a message to show when the pad opens (a pad that asks again under a new key) */
  initialMsg?: string | null;
}

/** Number pad for one instrument reading, with a one-line message above it. */
export function ReadingEntry(props: ReadingEntryProps) {
  const [value, setValue] = useState('');
  const [msg, setMsg] = useState<string | null>(props.initialMsg ?? null);
  const submit = () => {
    const v = Number(value);
    if (!value || !Number.isFinite(v)) return setMsg(props.invalidMsg);
    const again = props.onSubmit(v);
    if (again !== null) {
      setMsg(again);
      setValue('');
    }
  };
  return (
    <div className="reading-pad">
      {msg && (
        <p className="feedback warn" role="alert">
          ⚠ {msg}
        </p>
      )}
      <NumPad
        label={props.label}
        unit={props.unit}
        value={value}
        onChange={(v) => {
          setValue(v);
          setMsg(null);
        }}
        onSubmit={submit}
        submitLabel={props.submitLabel}
        deleteLabel={props.deleteLabel}
        onCancel={props.onCancel}
        cancelLabel={props.cancelLabel}
      />
    </div>
  );
}
