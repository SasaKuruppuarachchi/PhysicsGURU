import type { StageModule } from '../../../engine/stages';
import { useRun } from '../run';
import { useGame } from '../game';
import { CONFIG } from '../content';
import { useExpT } from '../i18n';
import { HoldButton } from '../../../ui/controls';
import { WeighPanel, autoWeigh, waitWeigh } from './weigh';

const IDEAL_GAP = 0.0125;
/** the lab sheet's limits for the level once the sample is in: 1 cm – 1.5 cm below the rim */
const MIN_GAP = 0.01;
const MAX_GAP = 0.015;

function Panel() {
  const et = useExpT();
  const at = useRun((s) => s.calorimeterAt);
  const pouring = useRun((s) => s.pouring);
  useRun((s) => s.hudTick); // refresh the level text
  const practice = useGame((s) => s.mode === 'practice');
  const lab = useRun.getState().lab;
  const gapNow = lab.gapBelowRim(false);
  const gapCm = (gapNow * 100).toFixed(1);
  // how far the sample will raise the level: fill to this much below the rim now
  const targetCm = ((IDEAL_GAP + gapNow - lab.gapBelowRim(true)) * 100).toFixed(1);
  const hasWater = lab.state.waterMass > 0;
  const gapAfter = lab.gapBelowRim(true);
  const tooMuch = practice && hasWater && gapAfter < MIN_GAP;
  const levelOk = practice && hasWater && gapAfter >= MIN_GAP && gapAfter <= MAX_GAP;
  if (at === 'balance') {
    return (
      <>
        <button
          className="btn small"
          onClick={() => useRun.setState({ calorimeterAt: 'stand', camera: 'pour' })}
        >
          {et('weigh.back')}
        </button>
        <WeighPanel which="m2" />
      </>
    );
  }
  return (
    <div className="stack">
      {practice && <p className="muted">{et('stage.m2.target', { cm: targetCm })}</p>}
      <p
        data-testid="water-level"
        className={tooMuch ? 'water-level too-much' : 'water-level'}
        data-too-much={tooMuch || undefined}
      >
        {et('pour.level', { cm: gapCm })}
        {tooMuch && <strong> · ⚠ {et('pour.tooMuch')}</strong>}
        {levelOk && <strong> · ✓ {et('pour.levelOk')}</strong>}
      </p>
      <div className="row">
        <HoldButton
          className={'primary' + (pouring ? ' active' : '')}
          testId="pour"
          onDown={() => useRun.setState({ pouring: true })}
          onUp={() => useRun.setState({ pouring: false })}
        >
          🫗 {et('pour.hold')}
        </HoldButton>
        <button
          className="btn"
          onClick={() => useRun.getState().lab.removeWater(CONFIG.removeStep)}
          disabled={lab.state.waterMass <= 0}
        >
          {et('pour.back')}
        </button>
      </div>
      <button
        className={levelOk ? 'btn primary' : 'btn'}
        data-testid="weigh"
        disabled={lab.state.waterMass <= 0}
        onClick={() => {
          useGame.setState({
            procedure: {
              ...useGame.getState().procedure,
              gapBelowRimCm: Math.round(lab.gapBelowRim(true) * 1000) / 10,
            },
          });
          useRun.setState({ calorimeterAt: 'balance', camera: 'balance' });
        }}
      >
        ⚖ {et('weigh.button')}
      </button>
    </div>
  );
}

export const waterStage: StageModule = {
  id: 'm2',
  camera: 'pour',
  titleKey: 'stage.m2.title',
  instrKey: 'stage.m2.instr',
  hintKey: 'stage.m2.hint',
  enter: () => useRun.setState({ calorimeterAt: 'stand' }),
  useWaitingFor: () => {
    const weighed = useGame((s) => s.readings.m2 !== null);
    useRun((s) => s.hudTick); // the water mass is read from the lab
    if (weighed) return null;
    return useRun.getState().lab.state.waterMass > 0 ? waitWeigh('m2') : 'wait.pour';
  },
  beforeNext: async () => {
    useRun.setState({ calorimeterAt: 'stand', pouring: false });
    return true;
  },
  autoFill: () => {
    const lab = useRun.getState().lab;
    lab.pourWater(lab.waterMassForGap(IDEAL_GAP) - lab.state.waterMass);
    useGame.setState({
      procedure: { ...useGame.getState().procedure, gapBelowRimCm: IDEAL_GAP * 100 },
    });
    autoWeigh('m2');
  },
  Panel,
};
