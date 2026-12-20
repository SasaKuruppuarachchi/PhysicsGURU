import type { StageModule } from '../../../engine/stages';
import { moveCalorimeter, useRun } from '../run';
import { useGame } from '../game';
import { useExpT } from '../i18n';
import { closeTrial } from '../readings';
import { offerStop } from '../trials';
import { WeighControls } from '../ui/ReadingPad';
import { autoWeigh, useWeighed, waitWeigh } from './weigh';

function Panel() {
  const et = useExpT();
  const at = useRun((s) => s.calAt);
  useRun((s) => s.hudTick);
  const weighed = useWeighed('m3');
  const wet = useRun.getState().lab.wallWet;
  return (
    <div className="stack">
      <p data-testid="wall-state" data-wet={wet || undefined}>
        {wet ? `⚠ ${et('m3.wet')}` : `✓ ${et('m3.dry')}`}
      </p>
      {at !== 'balance' ? (
        <button
          className="btn primary"
          data-testid="weigh"
          onClick={() => {
            moveCalorimeter('balance');
            useRun.setState({ camera: 'balance' });
          }}
        >
          ⚖ {et('weigh.button')}
        </button>
      ) : (
        <>
          {!weighed && (
            <button
              className="btn small"
              onClick={() => {
                moveCalorimeter('jacket');
                useRun.setState({ camera: 'jacket' });
              }}
            >
              {et('weigh.back')}
            </button>
          )}
          <WeighControls which="m3" />
        </>
      )}
    </div>
  );
}

export const m3Stage: StageModule = {
  id: 'm3',
  camera: 'jacket',
  titleKey: 'stage.m3.title',
  instrKey: 'stage.m3.instr',
  hintKey: 'stage.m3.hint',
  useWaitingFor: () => (useWeighed('m3') ? null : waitWeigh('m3')),
  beforeNext: async () => {
    closeTrial();
    moveCalorimeter('bench');
    await offerStop();
    return true;
  },
  autoFill: () => {
    autoWeigh('m3');
    useGame.setState({ feedback: null });
  },
  Panel,
};
