import { ReadingEntry } from '../../../ui/ReadingEntry';
import { MassReadingButton as SharedMassButton } from '../../../ui/BalanceControls';
import {
  ThermoLook as SharedLook,
  ThermoReadingButton as SharedReadButton,
} from '../../../ui/ThermoButtons';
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
    <SharedReadButton
      label={props.label}
      onRead={() => {
        useGame.setState({
          reading: { kind: 'thermo', which: props.which, purpose: props.purpose },
        });
        useRun.setState({ zoom: props.which, eyeOffset: 0 });
      }}
    />
  );
}

/** Look at the thermometer at any time; practice mode adds an approximate live value. */
export function ThermoLook({ which }: { which: ThermoId }) {
  const zoom = useRun((s) => s.zoom);
  const practice = useGame((s) => s.mode === 'practice');
  const reading = useGame((s) => s.reading !== null);
  const temp = useRun((s) =>
    s.hudTick >= 0 ? thermoTemp(s.lab, which, s.calorimeterAt === 'stand') : 0,
  );
  const looking = zoom === which;
  return (
    <SharedLook
      id={which}
      looking={looking}
      onToggle={() => useRun.setState({ zoom: looking ? null : which, eyeOffset: 0 })}
      approx={practice && !reading ? temp : null}
    />
  );
}

export function MassReadingButton({ which }: { which: 'm1' | 'm2' | 'm3' }) {
  const done = useGame((s) => s.readings[which]);
  const atBalance = useRun((s) => s.calorimeterAt === 'balance');
  if (!atBalance) return null;
  return (
    <SharedMassButton
      name={which}
      value={done ? done.value : null}
      onOpen={() => useGame.setState({ reading: { kind: 'mass', which } })}
    />
  );
}

const NAMES = { m1: 'm₁', m2: 'm₂', m3: 'm₃' } as const;

/** The number pad for the pending reading (replaces the stage controls while open). */
export function ReadingPad({ task }: { task: ReadingTask }) {
  const et = useExpT();
  const t = useT();
  const close = () => {
    useGame.setState({ reading: null });
    useRun.setState({ zoom: null });
  };
  const submit = (v: number): string | null => {
    const r = submitReading(task, v);
    if (r.retry) return et('reading.checkAgain');
    useGame.setState({
      feedback:
        r.ok && task.kind === 'mass' && useGame.getState().mode === 'practice'
          ? { key: 'reading.ok', tone: 'ok' }
          : null,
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
      onCancel={task.kind === 'mass' ? close : undefined}
      cancelLabel={t('common.cancel')}
    />
  );
}
