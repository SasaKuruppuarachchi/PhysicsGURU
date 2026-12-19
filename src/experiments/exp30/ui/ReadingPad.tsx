import { ReadingEntry } from '../../../ui/ReadingEntry';
import {
  ThermoLook as SharedLook,
  ThermoReadingButton as SharedReadButton,
} from '../../../ui/ThermoButtons';
import { useT } from '../../../i18n';
import { useRun } from '../run';
import { useGame, type ReadingPurpose, type ReadingTask } from '../game';
import { submitReading } from '../readings';
import { useExpT } from '../i18n';
import { thermoTemp } from '../truth';

/** Open the zoomed thermometer and the number pad for a reading. */
export function openThermoReading(purpose: ReadingPurpose): void {
  useGame.setState({ reading: { kind: 'thermo', purpose } });
  useRun.setState({ zoom: true, eyeOffset: 0, look: 'none' });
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
      onToggle={() => useRun.setState({ zoom: !zoom, eyeOffset: 0, look: 'none' })}
      approx={practice && !reading ? temp : null}
    />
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
    if (!r.rejected)
      useGame.setState({
        feedback:
          r.ok && useGame.getState().mode === 'practice'
            ? {
                key:
                  task.purpose === 'T2' || task.purpose === 'T1' ? 'reading.caught' : 'reading.ok',
                tone: 'ok',
              }
            : null,
      });
    close();
    return null;
  };
  return (
    <ReadingEntry
      label={et('reading.prompt')}
      unit="°C"
      submitLabel={et('reading.confirm')}
      deleteLabel={et('numpad.del')}
      invalidMsg={et('reading.invalid')}
      onSubmit={submit}
      onCancel={close}
      cancelLabel={t('common.cancel')}
    />
  );
}
