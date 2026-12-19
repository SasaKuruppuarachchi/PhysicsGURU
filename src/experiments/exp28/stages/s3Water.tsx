import type { StageModule } from '../../../engine/stages';
import { useRun } from '../run';
import { useGame } from '../game';
import { CONFIG } from '../content';
import { useExpT } from '../i18n';
import { HoldButton } from '../../../ui/controls';
import { WeighControls } from '../ui/ReadingPad';
import { autoWeigh, useWeighed, waitWeigh } from './weigh';

function Panel() {
  const et = useExpT();
  const at = useRun((s) => s.calorimeterAt);
  const pouring = useRun((s) => s.pouring);
  useRun((s) => s.hudTick); // refresh the level text
  const practice = useGame((s) => s.mode === 'practice');
  const trial = useGame((s) => s.readings.trials.length);
  const lab = useRun.getState().lab;
  const share = lab.fillShare();
  const hasWater = lab.state.waterMass > 0;
  const tooMuch = practice && hasWater && share > CONFIG.fillShare.max;
  const ok = practice && share >= CONFIG.fillShare.min && share <= CONFIG.fillShare.max;
  if (at === 'balance') {
    return (
      <>
        <button
          className="btn small"
          onClick={() => useRun.setState({ calorimeterAt: 'supports', camera: 'pour' })}
        >
          {et('weigh.back')}
        </button>
        <WeighControls which="m2" />
      </>
    );
  }
  return (
    <div className="stack">
      {trial > 1 && <p className="muted">{et('trial.fresh', { n: trial })}</p>}
      <p
        data-testid="water-level"
        className={tooMuch ? 'water-level too-much' : 'water-level'}
        data-too-much={tooMuch || undefined}
      >
        {et('pour.share', { p: Math.round(share * 100) })}
        {tooMuch && <strong> · ⚠ {et('pour.tooMuch')}</strong>}
        {ok && <strong> · ✓ {et('pour.shareOk')}</strong>}
      </p>
      <div className="row">
        <HoldButton
          className={'primary' + (pouring ? ' active' : '')}
          testId="pour"
          onDown={() => useRun.setState({ pouring: true })}
          onUp={() => useRun.setState({ pouring: false })}
        >
          🫗 {et('pour.holdWarm')}
        </HoldButton>
        <button
          className="btn"
          onClick={() => useRun.getState().lab.removeWater(CONFIG.removeStep)}
          disabled={!hasWater}
        >
          {et('pour.back')}
        </button>
      </div>
      <button
        className={ok ? 'btn primary' : 'btn'}
        data-testid="weigh"
        disabled={!hasWater}
        onClick={() =>
          useRun.setState({ calorimeterAt: 'balance', camera: 'balance', pouring: false })
        }
      >
        ⚖ {et('weigh.button')}
      </button>
    </div>
  );
}

function recordShare(): void {
  const g = useGame.getState();
  const share = Math.round(useRun.getState().lab.fillShare() * 1000) / 1000;
  const fillShare = g.procedure.fillShare.slice(0, g.readings.trials.length - 1);
  useGame.setState({ procedure: { ...g.procedure, fillShare: [...fillShare, share] } });
}

export const waterStage: StageModule = {
  id: 'm2',
  camera: 'pour',
  titleKey: 'stage.m2.title',
  instrKey: 'stage.m2.instr',
  hintKey: 'stage.m2.hint',
  enter: () => useRun.setState({ calorimeterAt: 'supports', thermoIn: false }),
  useWaitingFor: () => {
    const weighed = useWeighed('m2');
    useRun((s) => s.hudTick); // the water mass is read from the lab
    if (weighed) return null;
    return useRun.getState().lab.state.waterMass > 0 ? waitWeigh('m2') : 'wait.pour';
  },
  beforeNext: async () => {
    recordShare();
    useRun.setState({ calorimeterAt: 'supports', pouring: false });
    return true;
  },
  autoFill: () => {
    const lab = useRun.getState().lab;
    lab.pourWater(lab.waterMassForShare(CONFIG.fillShare.ideal) - lab.state.waterMass);
    autoWeigh('m2');
  },
  Panel,
};
