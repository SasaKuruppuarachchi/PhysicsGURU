import type { StageModule } from '../../../engine/stages';
import { useRun } from '../run';
import { useGame } from '../game';
import { useExpT } from '../i18n';
import { openThermoReading, submitReading } from '../readings';
import { trueReading } from '../truth';
import { ThermoLook, ThermoReadingButton } from '../ui/ReadingPad';

type Which = 'room1' | 'room2';

function Panel({ which }: { which: Which }) {
  const et = useExpT();
  const room = useGame((s) => s.readings[which]);
  return (
    <div className="stack">
      <ThermoLook />
      {room ? (
        <p data-testid="room-done">
          {which === 'room1' ? 'θ′' : 'θ″'} = {room.value.toFixed(1)} °C ✓
        </p>
      ) : (
        <ThermoReadingButton label={et('room.read')} onRead={() => openThermoReading(which)} />
      )}
    </div>
  );
}

/** θ′ at the start and θ″ at the end: the thermometer in the room air. */
export function makeRoomStage(which: Which): StageModule {
  return {
    id: which,
    camera: 'thermo',
    titleKey: `stage.${which}.title`,
    instrKey: `stage.${which}.instr`,
    hintKey: `stage.${which}.hint`,
    enter: () => useRun.setState({ thermoIn: false, calorimeterAt: 'stand' }),
    useWaitingFor: () => useGame((s) => (s.readings[which] ? null : 'wait.room')),
    autoFill: () => {
      submitReading({ kind: 'thermo', purpose: which }, trueReading(useRun.getState().lab, false));
    },
    Panel: () => <Panel which={which} />,
  };
}
