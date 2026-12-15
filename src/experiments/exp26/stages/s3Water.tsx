import type { StageModule } from '../../../engine/stages';
import { DENSITY_WATER } from '../../../sim/materials';
import { useRun } from '../run';
import { useGame } from '../game';
import { CONFIG } from '../content';
import { useExpT } from '../i18n';
import { HoldButton } from '../../../ui/controls';
import { WeighPanel, autoWeigh } from './weigh';

const IDEAL_GAP = 0.0125;

function targetWaterLevel(): number {
  const lab = useRun.getState().lab;
  return lab.waterMassForGap(IDEAL_GAP) / DENSITY_WATER / lab.calorimeterArea;
}

function Panel() {
  const et = useExpT();
  const at = useRun((s) => s.calorimeterAt);
  const pouring = useRun((s) => s.pouring);
  useRun((s) => s.hudTick); // refresh the level text
  const practice = useGame((s) => s.mode === 'practice');
  const lab = useRun.getState().lab;
  const gapCm = (lab.gapBelowRim(false) * 100).toFixed(1);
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
      {practice && <p className="muted">{et('stage.m2.ghost')}</p>}
      <p data-testid="water-level">{et('pour.level', { cm: gapCm })}</p>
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
        className="btn"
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
  enter: () =>
    useRun.setState({
      calorimeterAt: 'stand',
      ghostLevel: useGame.getState().mode === 'practice' ? targetWaterLevel() : null,
    }),
  useCanAdvance: () => useGame((s) => s.readings.m2 !== null),
  beforeNext: async () => {
    useRun.setState({ calorimeterAt: 'stand', ghostLevel: null, pouring: false });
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
