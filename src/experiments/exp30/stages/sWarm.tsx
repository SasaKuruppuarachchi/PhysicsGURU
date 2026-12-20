import type { StageModule } from '../../../engine/stages';
import { warmToClear } from '../../../sim/dewProcedure';
import { useRun } from '../run';
import { currentTrial, useGame } from '../game';
import { useExpT } from '../i18n';
import { closeTrial, submitReading } from '../readings';
import { trueReading } from '../truth';
import { offerStop } from '../trials';
import { ThermoLook, ThermoReadingButton, openThermoReading } from '../ui/ReadingPad';
import { WallsLook } from '../ui/WallsLook';
import { StirAndSpeed } from './stir';
import { resetMeltWatch } from '../driver';

function Panel() {
  const et = useExpT();
  const trial = useGame((s) => currentTrial(s));
  useRun((s) => s.hudTick);
  const ice = useRun.getState().lab.state.pieces.length > 0;
  return (
    <div className="stack">
      {ice && <p className="muted">{et('warm.iceLeft')}</p>}
      <WallsLook />
      <ThermoLook />
      <div className="row">
        <StirAndSpeed />
      </div>
      {trial.T1 ? (
        <p data-testid="T1-done">T₁ = {trial.T1.value.toFixed(1)} °C ✓</p>
      ) : (
        <ThermoReadingButton
          label={et('warm.readT1')}
          onRead={() => {
            useRun.setState({ look: 'none' });
            openThermoReading('T1');
          }}
        />
      )}
    </div>
  );
}

export const warmStage: StageModule = {
  id: 'warm',
  camera: 'cool',
  titleKey: 'stage.warm.title',
  instrKey: 'stage.warm.instr',
  hintKey: 'stage.warm.hint',
  enter: () => {
    useRun.setState({ thermoIn: true, piece: null });
    resetMeltWatch();
  },
  useWaitingFor: () => useGame((s) => (currentTrial(s).T1 ? null : 'wait.T1')),
  beforeNext: async () => {
    closeTrial();
    useRun.setState({ speed: 1, stirUntil: -1, look: 'none' });
    await offerStop();
    return true;
  },
  autoFill: () => {
    const lab = useRun.getState().lab;
    useRun.setState({ thermoIn: true });
    warmToClear(lab);
    submitReading({ kind: 'thermo', purpose: 'T1' }, trueReading(lab, true));
  },
  Panel,
};
