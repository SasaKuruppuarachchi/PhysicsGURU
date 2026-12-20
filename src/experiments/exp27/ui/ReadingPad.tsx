import { ReadingEntry } from '../../../ui/ReadingEntry';
import {
  BalanceControls as SharedBalance,
  MassReadingButton as SharedMassButton,
} from '../../../ui/BalanceControls';
import {
  ThermoLook as SharedLook,
  ThermoReadingButton as SharedReadButton,
} from '../../../ui/ThermoButtons';
import { useT } from '../../../i18n';
import { useRun } from '../run';
import { massOf, useGame, type MassWhich, type ReadingTask } from '../game';
import { MASS_NAMES, massOnPan, submitReading } from '../readings';
import { useExpT } from '../i18n';
import { thermoTemp } from '../truth';

export function ThermoReadingButton(props: { label: string; onRead: () => void }) {
  return <SharedReadButton label={props.label} onRead={props.onRead} />;
}

/** Look at the thermometer at any time; practice mode adds an approximate live value. */
export function ThermoLook() {
  const zoom = useRun((s) => s.zoom);
  const practice = useGame((s) => s.mode === 'practice');
  const reading = useGame((s) => s.reading !== null);
  const temp = useRun((s) => (s.hudTick >= 0 ? thermoTemp(s.lab, s.thermoIn) : 0));
  return (
    <SharedLook
      id="calorimeter"
      looking={zoom}
      onToggle={() => useRun.setState({ zoom: !zoom, eyeOffset: 0 })}
      approx={practice && !reading ? temp : null}
    />
  );
}

/** Balance riders and the mass button, while the calorimeter is on the pan. */
export function WeighControls({ which }: { which: MassWhich }) {
  const riders = useRun((s) => s.riders);
  const atBalance = useRun((s) => s.calorimeterAt === 'balance');
  const done = useGame((s) => massOf(which, s));
  if (!atBalance) return null;
  return (
    <>
      <SharedBalance
        riders={riders}
        onChange={(r) => useRun.setState({ riders: r })}
        trueMassG={massOnPan()}
      />
      <SharedMassButton
        name={MASS_NAMES[which]}
        value={done ? done.value : null}
        onOpen={() => useGame.setState({ reading: { kind: 'mass', which } })}
      />
    </>
  );
}

/** The number pad for the pending reading (replaces the stage controls while open). */
export function ReadingPad({ task }: { task: ReadingTask }) {
  const et = useExpT();
  const t = useT();
  // a half-minute reading cannot be skipped: the clock waits for it (no cancel)
  const timed = task.kind === 'thermo' && (task.purpose === 'water' || task.purpose === 'liquid');
  const close = () => {
    useGame.setState({ reading: null });
    useRun.setState({ zoom: false });
  };
  const submit = (v: number): string | null => {
    const r = submitReading(task, v);
    if (r.retry) return et('reading.checkAgain');
    useGame.setState({
      feedback:
        r.ok && useGame.getState().mode === 'practice' ? { key: 'reading.ok', tone: 'ok' } : null,
    });
    // between half-minute readings the zoom stays open: the student watches the mercury fall
    if (timed) useGame.setState({ reading: null });
    else close();
    return null;
  };
  return (
    <ReadingEntry
      label={task.kind === 'mass' ? MASS_NAMES[task.which] : et('reading.prompt')}
      unit={task.kind === 'mass' ? 'g' : '°C'}
      submitLabel={et('reading.confirm')}
      deleteLabel={et('numpad.del')}
      invalidMsg={et('reading.invalid')}
      onSubmit={submit}
      onCancel={timed ? undefined : close}
      cancelLabel={t('common.cancel')}
    />
  );
}
