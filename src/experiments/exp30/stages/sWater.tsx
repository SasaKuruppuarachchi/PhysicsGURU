import type { StageModule } from '../../../engine/stages';
import { useRun } from '../run';
import { askConfirm, patchProcedure, useGame } from '../game';
import { CONFIG } from '../content';
import { useExpT } from '../i18n';
import { HoldButton } from '../../../ui/controls';
import { fillDew } from '../../../sim/dewProcedure';

function Panel() {
  const et = useExpT();
  const pouring = useRun((s) => s.pouring);
  useRun((s) => s.hudTick); // refresh the level text
  const practice = useGame((s) => s.mode === 'practice');
  const lab = useRun.getState().lab;
  const share = lab.fillShare();
  const hasWater = lab.state.waterMass > 0;
  const tooMuch = practice && hasWater && share > CONFIG.fillShare.max;
  const ok = practice && share >= CONFIG.fillShare.min && share <= CONFIG.fillShare.max;
  return (
    <div className="stack">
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
          🫗 {et('pour.hold')}
        </HoldButton>
        <button
          className="btn"
          onClick={() => useRun.getState().lab.removeWater(CONFIG.removeStep)}
          disabled={!hasWater}
        >
          {et('pour.back')}
        </button>
      </div>
    </div>
  );
}

export const waterStage: StageModule = {
  id: 'water',
  camera: 'pour',
  titleKey: 'stage.water.title',
  instrKey: 'stage.water.instr',
  hintKey: 'stage.water.hint',
  enter: () => useRun.setState({ thermoIn: false }),
  useWaitingFor: () => {
    useRun((s) => s.hudTick);
    return useRun.getState().lab.state.waterMass > 0 ? null : 'wait.pour';
  },
  beforeNext: async () => {
    useRun.setState({ pouring: false });
    const share = useRun.getState().lab.fillShare();
    const off = share < CONFIG.fillShare.min || share > CONFIG.fillShare.max;
    if (off && useGame.getState().mode === 'practice' && !(await askConfirm('pour.confirmLevel')))
      return false;
    patchProcedure({ fillShare: Math.round(share * 1000) / 1000 });
    return true;
  },
  autoFill: () => fillDew(useRun.getState().lab, CONFIG.fillShare.ideal),
  Panel,
};
