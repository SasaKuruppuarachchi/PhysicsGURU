import type { StageModule } from '../../../engine/stages';
import { useRun, type Speed } from '../run';
import { addMistake, useGame } from '../game';
import { CONFIG } from '../content';
import { useExpT } from '../i18n';
import { SpeedSelect } from '../../../ui/controls';
import { ThermoLook, ThermoReadingButton } from '../ui/ReadingPad';
import { ReadingsList } from '../../../ui/ReadingsList';
import { advanceToMark } from '../driver';
import { submitReading } from '../readings';
import { trueReading } from '../truth';

function nextHeatingMark(): number | null {
  const boil = useRun.getState().boilT;
  if (boil === null) return null;
  return boil + CONFIG.heatingInterval * (useGame.getState().readings.heating.length + 1);
}

function Panel() {
  const et = useExpT();
  const lit = useRun((s) => s.lab.state.burnerOn && s.hudTick >= 0);
  const boilT = useRun((s) => s.boilT);
  const atMark = useRun((s) => s.atMark);
  const speed = useRun((s) => s.speed);
  const heating = useGame((s) => s.readings.heating);
  return (
    <div className="stack">
      <ThermoLook which="steam" />
      {!lit ? (
        <button
          className="btn primary big"
          data-testid="light-burner"
          onClick={() => {
            useRun.getState().lab.setBurner(true);
            useRun.setState({ hudTick: useRun.getState().hudTick + 0.001 });
          }}
        >
          🔥 {et('heat.light')}
        </button>
      ) : boilT === null ? (
        <p>{et('heat.waitBoil')}</p>
      ) : atMark ? (
        <ThermoReadingButton
          which="steam"
          purpose="heating"
          label={et('heat.readPrompt', { n: heating.length + 1 })}
        />
      ) : (
        <p className="muted">{et('heat.waitMinute')}</p>
      )}
      {lit && !atMark && (
        <SpeedSelect<Speed>
          label={et('speed.label')}
          value={speed}
          options={[1, 10, 30]}
          onChange={(s) => useRun.setState({ speed: s })}
        />
      )}
      {heating.length > 0 && (
        <ReadingsList
          rows={heating.map((r) => [String(r.t / 60), r.value.toFixed(1)])}
          headers={[et('readings.minute'), et('readings.temp')]}
        />
      )}
    </div>
  );
}

export const heatStage: StageModule = {
  id: 'heat',
  camera: 'heater',
  titleKey: 'stage.heat.title',
  instrKey: 'stage.heat.instr',
  hintKey: 'stage.heat.hint',
  enter: () => useRun.setState({ calorimeterAt: 'stand', nextMark: nextHeatingMark }),
  useWaitingFor: () => useGame((s) => (s.readings.heating.length >= 2 ? null : 'wait.heat')),
  beforeNext: async (confirm) => {
    const h = useGame.getState().readings.heating;
    const steady = h.length >= 2 && h[h.length - 1]!.value === h[h.length - 2]!.value;
    if (!steady) {
      if (!(await confirm('heat.confirmNotSteady'))) return false;
      addMistake('steady_not_checked');
    }
    const g = useGame.getState();
    useGame.setState({ readings: { ...g.readings, thetaS: h[h.length - 1]!.value } });
    useRun.setState({ nextMark: null, running: true, atMark: false, speed: 1 });
    return true;
  },
  autoFill: () => {
    useRun.getState().lab.setBurner(true);
    useRun.setState({ nextMark: nextHeatingMark });
    for (let i = 0; i < 60; i++) {
      // wait for boiling, then read at each minute mark until two readings are equal
      if (!advanceToMark(1800)) break;
      submitReading(
        { kind: 'thermo', which: 'steam', purpose: 'heating' },
        trueReading(useRun.getState().lab, 'steam'),
      );
      const h = useGame.getState().readings.heating;
      if (h.length >= 2 && h[h.length - 1]!.value === h[h.length - 2]!.value) break;
    }
  },
  Panel,
};
