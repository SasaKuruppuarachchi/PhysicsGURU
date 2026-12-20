import type { StageModule } from '../../../engine/stages';
import { runSteam } from '../../../sim/steamProcedure';
import { moveCalorimeter, useRun } from '../run';
import { currentTrial, useGame } from '../game';
import { useExpT } from '../i18n';
import { submitReading } from '../readings';
import { trueReading } from '../truth';
import { ThermoLook, ThermoReadingButton, openThermoReading } from '../ui/ReadingPad';
import { StirAndSpeed, SteamStatus } from './controls';

function Panel() {
  const et = useExpT();
  const theta1 = useGame((s) => currentTrial(s).theta1);
  return (
    <div className="stack">
      <p className="muted">{et('theta1.why')}</p>
      <ThermoLook />
      {theta1 ? (
        <p data-testid="theta1-done">θ₁ = {theta1.value.toFixed(1)} °C ✓</p>
      ) : (
        <ThermoReadingButton label={et('theta1.read')} onRead={() => openThermoReading('theta1')} />
      )}
      <div className="row">
        <StirAndSpeed speedOk={false} />
      </div>
      <SteamStatus />
    </div>
  );
}

export const theta1Stage: StageModule = {
  id: 'theta1',
  camera: 'jacket',
  titleKey: 'stage.theta1.title',
  instrKey: 'stage.theta1.instr',
  hintKey: 'stage.theta1.hint',
  enter: () => moveCalorimeter('jacket'),
  useWaitingFor: () => useGame((s) => (currentTrial(s).theta1 ? null : 'wait.theta1')),
  autoFill: () => {
    const lab = useRun.getState().lab;
    runSteam(lab, 10, 2);
    submitReading({ kind: 'thermo', purpose: 'theta1' }, trueReading(lab));
  },
  Panel,
};
