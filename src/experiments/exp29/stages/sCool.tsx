import type { StageModule } from '../../../engine/stages';
import { coolTo, waitSteady } from '../../../sim/steamProcedure';
import { moveCalorimeter, useRun } from '../run';
import { askConfirm, useGame } from '../game';
import { CONFIG } from '../content';
import { useExpT } from '../i18n';
import { thermoTemp } from '../truth';
import { offTarget, theta1Target } from '../targets';
import { ThermoLook } from '../ui/ReadingPad';
import { FlameControls, StirAndSpeed, SteamStatus } from './controls';

/** About θ₁ in the ice: take it out into the jacket. Practice confirms when far off. */
async function toJacket(): Promise<void> {
  const lab = useRun.getState().lab;
  const off = offTarget(thermoTemp(lab), theta1Target());
  if (useGame.getState().mode === 'practice' && off === 'high') {
    if (!(await askConfirm('cool.confirmHigh'))) return;
  }
  moveCalorimeter('jacket');
  useRun.setState({ camera: 'jacket' });
}

function Panel() {
  const et = useExpT();
  const practice = useGame((s) => s.mode === 'practice');
  const at = useRun((s) => s.calAt);
  useRun((s) => s.hudTick);
  const lab = useRun.getState().lab;
  const target = theta1Target();
  const off = offTarget(thermoTemp(lab), target);
  return (
    <div className="stack">
      {practice && target !== null && (
        <p className="muted" data-testid="theta1-target">
          {et('cool.target', { t: target.toFixed(1), d: CONFIG.startBelow })}
        </p>
      )}
      <ThermoLook />
      {at === 'ice' ? (
        <button className="btn primary" data-testid="to-jacket" onClick={() => void toJacket()}>
          ➡️ {et('cool.toJacket')}
        </button>
      ) : (
        <button
          className="btn primary"
          data-testid="to-ice"
          onClick={() => {
            moveCalorimeter('ice');
            useRun.setState({ camera: 'ice' });
          }}
        >
          🧊 {et('cool.toIce')}
        </button>
      )}
      {practice && at === 'jacket' && off === 'low' && (
        <p className="bath-warn" data-testid="cool-warn" role="status">
          ⚠️ {et('cool.tooCold')}
        </p>
      )}
      <div className="row">
        <StirAndSpeed />
      </div>
      <SteamStatus />
      <FlameControls />
    </div>
  );
}

export const coolStage: StageModule = {
  id: 'cool',
  camera: 'ice',
  titleKey: 'stage.cool.title',
  instrKey: 'stage.cool.instr',
  hintKey: 'stage.cool.hint',
  useWaitingFor: () => {
    const at = useRun((s) => s.calAt);
    const steady = useRun((s) => (s.hudTick >= 0 ? s.lab.steady : false));
    const cooled = useRun((s) => {
      void s.hudTick;
      const target = theta1Target();
      return target !== null && thermoTemp(s.lab) <= target + CONFIG.targetTol + 0.05;
    });
    if (at === 'bench') return 'wait.toIce';
    if (at === 'ice') return cooled ? 'wait.toJacket' : 'wait.cool';
    return steady ? null : 'wait.steady';
  },
  beforeNext: async (confirm) => {
    const off = offTarget(thermoTemp(useRun.getState().lab), theta1Target());
    if (off && !(await confirm(off === 'low' ? 'cool.confirmLow' : 'cool.confirmHigh')))
      return false;
    useRun.setState({ speed: 1, stirUntil: -1 });
    return true;
  },
  autoFill: () => {
    const lab = useRun.getState().lab;
    useRun.setState({ calAt: 'ice' });
    coolTo(lab, lab.hidden.roomTemp - CONFIG.startBelow);
    useRun.setState({ calAt: 'jacket' });
    waitSteady(lab);
  },
  Panel,
};
