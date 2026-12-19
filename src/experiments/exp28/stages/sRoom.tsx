import type { StageModule } from '../../../engine/stages';
import { useRun } from '../run';
import { useGame } from '../game';
import { useExpT } from '../i18n';
import { submitReading } from '../readings';
import { trueReading } from '../truth';
import { ThermoLook, ThermoReadingButton, openThermoReading } from '../ui/ReadingPad';

function Panel() {
  const et = useExpT();
  const room = useGame((s) => s.readings.room);
  return (
    <div className="stack">
      <ThermoLook />
      {room ? (
        <p data-testid="room-done">θ = {room.value.toFixed(1)} °C ✓</p>
      ) : (
        <ThermoReadingButton label={et('room.read')} onRead={() => openThermoReading('room')} />
      )}
    </div>
  );
}

export const roomStage: StageModule = {
  id: 'room',
  camera: 'thermo',
  titleKey: 'stage.room.title',
  instrKey: 'stage.room.instr',
  hintKey: 'stage.room.hint',
  enter: () => useRun.setState({ thermoIn: false, calorimeterAt: 'supports' }),
  useWaitingFor: () => useGame((s) => (s.readings.room ? null : 'wait.room')),
  autoFill: () => {
    const run = useRun.getState();
    submitReading({ kind: 'thermo', purpose: 'room' }, trueReading(run.lab, false));
  },
  Panel,
};
