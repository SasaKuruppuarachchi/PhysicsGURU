import type { StageModule } from '../../../engine/stages';
import { coolToward } from '../../../sim/iceProcedure';
import { resetNearWatch } from '../driver';
import { useRun } from '../run';
import { askConfirm, currentTrial, useGame } from '../game';
import { CONFIG } from '../content';
import { useExpT } from '../i18n';
import { submitReading } from '../readings';
import { thermoTemp, trueReading } from '../truth';
import { offTarget, theta1Target } from '../targets';
import { ThermoLook, ThermoReadingButton, openThermoReading } from '../ui/ReadingPad';
import { StirAndSpeed } from './stir';

async function readTheta1(): Promise<void> {
  const run = useRun.getState();
  const target = theta1Target();
  const now = thermoTemp(run.lab, run.thermoIn);
  const off = offTarget(now, target);
  if (useGame.getState().mode === 'practice' && off) {
    if (!(await askConfirm(off === 'high' ? 'theta1.confirmHigh' : 'theta1.confirmLow'))) return;
  }
  openThermoReading('theta1');
}

function Panel() {
  const et = useExpT();
  const practice = useGame((s) => s.mode === 'practice');
  const theta1 = useGame((s) => currentTrial(s).theta1);
  const target = theta1Target();
  return (
    <div className="stack">
      {practice && target !== null && (
        <p className="muted" data-testid="theta1-target">
          {et('theta1.target', { t: target.toFixed(1), d: CONFIG.startAbove })}
        </p>
      )}
      <ThermoLook />
      {theta1 ? (
        <p data-testid="theta1-done">θ₁ = {theta1.value.toFixed(1)} °C ✓</p>
      ) : (
        <ThermoReadingButton label={et('theta1.read')} onRead={() => void readTheta1()} />
      )}
      <div className="row">
        <StirAndSpeed />
      </div>
    </div>
  );
}

export const theta1Stage: StageModule = {
  id: 'theta1',
  camera: 'calorimeter',
  titleKey: 'stage.theta1.title',
  instrKey: 'stage.theta1.instr',
  hintKey: 'stage.theta1.hint',
  enter: () => {
    useRun.setState({ calorimeterAt: 'supports', thermoIn: true });
    resetNearWatch();
  },
  useWaitingFor: () => useGame((s) => (currentTrial(s).theta1 ? null : 'wait.theta1')),
  beforeNext: async () => {
    useRun.setState({ speed: 1, stirUntil: -1 });
    return true;
  },
  autoFill: () => {
    const run = useRun.getState();
    useRun.setState({ thermoIn: true });
    const room = run.lab.hidden.roomTemp;
    coolToward(run.lab, room + CONFIG.startAbove);
    submitReading({ kind: 'thermo', purpose: 'theta1' }, trueReading(run.lab, true));
  },
  Panel,
};
