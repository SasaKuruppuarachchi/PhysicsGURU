import type { StageModule } from '../../../engine/stages';
import { useRun } from '../run';
import { useGame } from '../game';
import { useExpT } from '../i18n';
import { submitReading } from '../readings';
import { trueReading } from '../truth';
import { ThermoLook, ThermoReadingButton, openThermoReading } from '../ui/ReadingPad';

/** θ₁ (before) or θ₂ (after): the room temperature, thermometer out of the water. */
function makeRoomStage(which: 'theta1' | 'theta2', id: 'room1' | 'room2'): StageModule {
  const name = which === 'theta1' ? 'θ₁' : 'θ₂';
  function Panel() {
    const et = useExpT();
    const r = useGame((s) => s.readings[which]);
    return (
      <div className="stack">
        <ThermoLook />
        {r ? (
          <p data-testid={`${which}-done`}>
            {name} = {r.value.toFixed(1)} °C ✓
          </p>
        ) : (
          <ThermoReadingButton
            label={et(id === 'room1' ? 'room.read1' : 'room.read2')}
            onRead={() => openThermoReading(which)}
          />
        )}
      </div>
    );
  }
  return {
    id,
    camera: 'thermo',
    titleKey: `stage.${id}.title`,
    instrKey: `stage.${id}.instr`,
    hintKey: `stage.${id}.hint`,
    enter: () => useRun.setState({ thermoIn: false, stirUntil: -1 }),
    useWaitingFor: () => useGame((s) => (s.readings[which] ? null : `wait.${id}`)),
    beforeNext: async () => {
      useRun.setState({ speed: 1 });
      return true;
    },
    autoFill: () => {
      const run = useRun.getState();
      submitReading({ kind: 'thermo', purpose: which }, trueReading(run.lab, false));
    },
    Panel,
  };
}

export const room1Stage = makeRoomStage('theta1', 'room1');
export const room2Stage = makeRoomStage('theta2', 'room2');
