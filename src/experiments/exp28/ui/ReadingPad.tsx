import { ReadingEntry } from '../../../ui/ReadingEntry';
import { MassReadingButton as SharedMassButton } from '../../../ui/BalanceControls';
import {
  ThermoLook as SharedLook,
  ThermoReadingButton as SharedReadButton,
} from '../../../ui/ThermoButtons';
import { BalanceControls as SharedBalance } from '../../../ui/BalanceControls';
import { useT } from '../../../i18n';
import { useRun } from '../run';
import { currentTrial, useGame, type ReadingTask } from '../game';
import { massOnPan, submitReading } from '../readings';
import { useExpT } from '../i18n';
import { thermoTemp } from '../truth';

const NAMES = { m1: 'm₁', m2: 'm₂', m3: 'm₃' } as const;

/** Open the zoomed thermometer and the number pad for a reading. */
export function openThermoReading(purpose: 'room' | 'theta1' | 'theta2'): void {
  useGame.setState({ reading: { kind: 'thermo', purpose } });
  useRun.setState({ zoom: true, eyeOffset: 0 });
}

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
export function WeighControls({ which }: { which: 'm1' | 'm2' | 'm3' }) {
  const riders = useRun((s) => s.riders);
  const atBalance = useRun((s) => s.calorimeterAt === 'balance');
  useRun((s) => s.hudTick); // dew drying changes the mass
  const done = useGame((s) => (which === 'm1' ? s.readings.m1 : currentTrial(s)[which]));
  if (!atBalance) return null;
  return (
    <>
      <SharedBalance
        riders={riders}
        onChange={(r) => useRun.setState({ riders: r })}
        trueMassG={massOnPan()}
      />
      <SharedMassButton
        name={NAMES[which]}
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
    close();
    return null;
  };
  return (
    <ReadingEntry
      label={task.kind === 'mass' ? NAMES[task.which] : et('reading.prompt')}
      unit={task.kind === 'mass' ? 'g' : '°C'}
      submitLabel={et('reading.confirm')}
      deleteLabel={et('numpad.del')}
      invalidMsg={et('reading.invalid')}
      onSubmit={submit}
      onCancel={close}
      cancelLabel={t('common.cancel')}
    />
  );
}
