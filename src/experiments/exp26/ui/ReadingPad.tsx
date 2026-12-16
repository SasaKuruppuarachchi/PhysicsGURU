import { useState } from 'react';
import { NumPad } from '../../../ui/NumPad';
import { useRun } from '../run';
import { useGame, type ReadingTask } from '../game';
import { submitReading } from '../readings';
import { useExpT } from '../i18n';
import { useT } from '../../../i18n';
import { thermoTemp, type ThermoId } from '../truth';

export function ThermoReadingButton(props: {
  which: ThermoId;
  purpose: 'heating' | 'thetaR' | 'table';
  label: string;
}) {
  return (
    <button
      className="btn primary big pulse"
      data-testid="read-thermo"
      onClick={() => {
        useGame.setState({
          reading: { kind: 'thermo', which: props.which, purpose: props.purpose },
        });
        useRun.setState({ zoom: props.which, eyeOffset: 0 });
      }}
    >
      🌡 {props.label}
    </button>
  );
}

/**
 * "Look at the thermometer" at any time (not only when a reading is due), plus — in practice mode
 * only — an approximate live value in whole degrees so the student can follow the heating or the
 * mixing. The exact reading must still be read off the scale (it is scored to one division).
 */
export function ThermoLook({ which }: { which: ThermoId }) {
  const et = useExpT();
  const zoom = useRun((s) => s.zoom);
  const practice = useGame((s) => s.mode === 'practice');
  const reading = useGame((s) => s.reading !== null);
  const temp = useRun((s) =>
    s.hudTick >= 0 ? thermoTemp(s.lab, which, s.calorimeterAt === 'stand') : 0,
  );
  const looking = zoom === which;
  return (
    <div className="row thermo-look">
      <button
        className={'btn small' + (looking ? ' active' : '')}
        data-testid={`look-${which}`}
        aria-pressed={looking}
        onClick={() => useRun.setState({ zoom: looking ? null : which, eyeOffset: 0 })}
      >
        🔍 {looking ? et('look.close') : et('look.open')}
      </button>
      {practice && !reading && (
        <output className="thermo-approx" data-testid={`approx-${which}`}>
          {et('look.approx', { t: Math.round(temp) })}
        </output>
      )}
    </div>
  );
}

export function MassReadingButton({ which }: { which: 'm1' | 'm2' | 'm3' }) {
  const et = useExpT();
  const done = useGame((s) => s.readings[which]);
  const atBalance = useRun((s) => s.calorimeterAt === 'balance');
  if (!atBalance) return null;
  return (
    <button
      className={'btn big' + (done ? '' : ' primary')}
      data-testid="enter-mass"
      onClick={() => useGame.setState({ reading: { kind: 'mass', which } })}
    >
      {done
        ? `${which.replace('m', 'm')} = ${done.value.toFixed(2)} g ✎`
        : et('reading.massPrompt', { name: which })}
    </button>
  );
}

const NAMES = { m1: 'm₁', m2: 'm₂', m3: 'm₃' } as const;

/** The number pad for the pending reading (replaces the stage controls while open). */
export function ReadingPad({ task }: { task: ReadingTask }) {
  const et = useExpT();
  const t = useT();
  const [value, setValue] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const close = () => {
    useGame.setState({ reading: null });
    useRun.setState({ zoom: null });
  };
  const submit = () => {
    const v = Number(value);
    if (!value || !Number.isFinite(v)) return setMsg(et('reading.invalid'));
    const r = submitReading(task, v);
    if (r.retry) {
      setMsg(et('reading.checkAgain'));
      setValue('');
      return;
    }
    useGame.setState({
      feedback:
        r.ok && task.kind === 'mass' && useGame.getState().mode === 'practice'
          ? { key: 'reading.ok', tone: 'ok' }
          : null,
    });
    close();
  };
  const label = task.kind === 'mass' ? NAMES[task.which] : et('reading.prompt');
  return (
    <div className="reading-pad">
      {msg && (
        <p className="feedback warn" role="alert">
          ⚠ {msg}
        </p>
      )}
      <NumPad
        label={label}
        unit={task.kind === 'mass' ? 'g' : '°C'}
        value={value}
        onChange={(v) => {
          setValue(v);
          setMsg(null);
        }}
        onSubmit={submit}
        submitLabel={et('reading.confirm')}
        deleteLabel={et('numpad.del')}
        onCancel={task.kind === 'mass' ? close : undefined}
        cancelLabel={t('common.cancel')}
      />
    </div>
  );
}
