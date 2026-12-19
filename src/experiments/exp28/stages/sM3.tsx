import type { StageModule } from '../../../engine/stages';
import { runStirred } from '../../../sim/iceProcedure';
import { SpeedSelect } from '../../../ui/controls';
import { useRun, type Speed } from '../run';
import { useGame } from '../game';
import { useExpT } from '../i18n';
import { closeTrial } from '../readings';
import { offerStop } from '../trials';
import { WeighControls } from '../ui/ReadingPad';
import { autoWeigh, useWeighed, waitWeigh } from './weigh';

function Panel() {
  const et = useExpT();
  const at = useRun((s) => s.calorimeterAt);
  const speed = useRun((s) => s.speed);
  useRun((s) => s.hudTick);
  const weighed = useWeighed('m3');
  const wet = useRun.getState().lab.wallWet;
  return (
    <div className="stack">
      <p data-testid="wall-state" data-wet={wet || undefined}>
        {wet ? `⚠ ${et('m3.wet')}` : `✓ ${et('m3.dry')}`}
      </p>
      {at === 'supports' ? (
        <>
          {wet && (
            <SpeedSelect<Speed>
              label={et('speed.label')}
              value={speed}
              options={[1, 10, 30, 60]}
              onChange={(s) => useRun.setState({ speed: s })}
            />
          )}
          <button
            className="btn primary"
            data-testid="weigh"
            onClick={() =>
              useRun.setState({ calorimeterAt: 'balance', camera: 'balance', speed: 1 })
            }
          >
            ⚖ {et('weigh.button')}
          </button>
        </>
      ) : (
        <>
          {!weighed && (
            <button
              className="btn small"
              onClick={() => useRun.setState({ calorimeterAt: 'supports', camera: 'calorimeter' })}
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
  camera: 'calorimeter',
  titleKey: 'stage.m3.title',
  instrKey: 'stage.m3.instr',
  hintKey: 'stage.m3.hint',
  enter: () => useRun.setState({ calorimeterAt: 'supports', thermoIn: false }),
  useWaitingFor: () => (useWeighed('m3') ? null : waitWeigh('m3')),
  beforeNext: async () => {
    closeTrial();
    useRun.setState({ calorimeterAt: 'supports', speed: 1 });
    await offerStop();
    return true;
  },
  autoFill: () => {
    const lab = useRun.getState().lab;
    for (let i = 0; i < 7200 && lab.wallWet; i++) runStirred(lab, 1, null);
    autoWeigh('m3');
    useGame.setState({ feedback: null });
  },
  Panel,
};
