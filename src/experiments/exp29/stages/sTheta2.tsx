import type { StageModule } from '../../../engine/stages';
import { stirToMax } from '../../../sim/steamProcedure';
import { readThermometer } from '../../../sim/instruments';
import { useRun } from '../run';
import { askConfirm, currentTrial, useGame } from '../game';
import { useExpT } from '../i18n';
import { submitReading, theta2Early } from '../readings';
import { SPEC } from '../truth';
import { ThermoLook, ThermoReadingButton, openThermoReading } from '../ui/ReadingPad';
import { StirAndSpeed } from './controls';

async function readTheta2(): Promise<void> {
  if (useGame.getState().mode === 'practice' && theta2Early()) {
    if (!(await askConfirm('theta2.confirmEarly'))) return;
  }
  openThermoReading('theta2');
}

function Panel() {
  const et = useExpT();
  const theta2 = useGame((s) => currentTrial(s).theta2);
  const practice = useGame((s) => s.mode === 'practice');
  useRun((s) => s.hudTick);
  const rising = theta2Early();
  return (
    <div className="stack">
      <p className="muted">{et('theta2.why')}</p>
      {practice && !theta2 && (
        <p data-testid="theta2-trend" role="status">
          {rising ? `⬆️ ${et('theta2.rising')}` : `↘️ ${et('theta2.turned')}`}
        </p>
      )}
      <ThermoLook />
      {theta2 ? (
        <p data-testid="theta2-done">θ₂ = {theta2.value.toFixed(1)} °C ✓</p>
      ) : (
        <ThermoReadingButton label={et('theta2.read')} onRead={() => void readTheta2()} />
      )}
      <div className="row">
        <StirAndSpeed speedOk={false} />
      </div>
    </div>
  );
}

export const theta2Stage: StageModule = {
  id: 'theta2',
  camera: 'jacket',
  titleKey: 'stage.theta2.title',
  instrKey: 'stage.theta2.instr',
  hintKey: 'stage.theta2.hint',
  useWaitingFor: () => useGame((s) => (currentTrial(s).theta2 ? null : 'wait.theta2')),
  beforeNext: async () => {
    useRun.setState({ stirUntil: -1 });
    return true;
  },
  autoFill: () => {
    const lab = useRun.getState().lab;
    stirToMax(lab);
    const max = lab.state.log.maxThermo ?? lab.state.thermo;
    submitReading({ kind: 'thermo', purpose: 'theta2' }, readThermometer(SPEC, max));
  },
  Panel,
};
