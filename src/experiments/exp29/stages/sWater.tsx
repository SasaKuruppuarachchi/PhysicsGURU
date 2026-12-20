import type { StageModule } from '../../../engine/stages';
import { moveCalorimeter, useRun } from '../run';
import { addMistake, useGame } from '../game';
import { CONFIG } from '../content';
import { useExpT } from '../i18n';
import { HoldButton } from '../../../ui/controls';
import { WeighControls } from '../ui/ReadingPad';
import { autoWeigh, useWeighed, waitWeigh } from './weigh';

/** The gap between the water and the rim, cm, and whether it is the sheet's 1 cm – 1.5 cm. */
function rim(): { cm: number; state: 'low' | 'ok' | 'high' } {
  const gap = useRun.getState().lab.rimGap();
  const state = gap > CONFIG.fillGap.max ? 'low' : gap < CONFIG.fillGap.min ? 'high' : 'ok';
  return { cm: Math.max(0, gap * 100), state };
}

function Panel() {
  const et = useExpT();
  const at = useRun((s) => s.calAt);
  const pouring = useRun((s) => s.pouring);
  useRun((s) => s.hudTick); // refresh the level text
  const practice = useGame((s) => s.mode === 'practice');
  const trial = useGame((s) => s.readings.trials.length);
  const lab = useRun.getState().lab;
  const hasWater = lab.state.waterMass > 0;
  const r = rim();
  if (at === 'balance') {
    return (
      <>
        <button
          className="btn small"
          onClick={() => {
            moveCalorimeter('bench');
            useRun.setState({ camera: 'pour' });
          }}
        >
          {et('weigh.back')}
        </button>
        <WeighControls which="m2" />
      </>
    );
  }
  const tooMuch = practice && hasWater && r.state === 'high';
  // full to the brim: what is poured now runs over the side (teen tester round 11)
  const brim = hasWater && r.cm < 0.05;
  const ok = practice && r.state === 'ok';
  return (
    <div className="stack">
      {trial > 1 && <p className="muted">{et('trial.fresh', { n: trial })}</p>}
      <p
        data-testid="water-level"
        className={tooMuch ? 'water-level too-much' : 'water-level'}
        data-too-much={tooMuch || undefined}
      >
        {hasWater ? et('pour.gap', { cm: r.cm.toFixed(1) }) : et('pour.empty')}
        {tooMuch && <strong> · ⚠ {et('pour.tooMuch')}</strong>}
        {ok && <strong> · ✓ {et('pour.gapOk')}</strong>}
      </p>
      {brim && (
        <p className="bath-warn" data-testid="pour-brim" role="status">
          ⚠️ {et('pour.brim')}
        </p>
      )}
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
      {tooMuch && (
        <p className="muted" data-testid="pour-remove-first">
          {et('pour.removeFirst')}
        </p>
      )}
      <button
        className={ok ? 'btn primary' : 'btn'}
        data-testid="weigh"
        disabled={!hasWater || tooMuch}
        onClick={() => {
          moveCalorimeter('balance');
          useRun.setState({ camera: 'balance' });
        }}
      >
        ⚖ {et('weigh.button')}
      </button>
    </div>
  );
}

function recordGap(): void {
  const g = useGame.getState();
  const mm = Math.round(useRun.getState().lab.rimGap() * 10000) / 10;
  const gaps = g.procedure.rimGapMm.slice(0, g.readings.trials.length - 1);
  useGame.setState({ procedure: { ...g.procedure, rimGapMm: [...gaps, mm] } });
}

/** auto-fill's rim gaps, trial by trial, m */
const AUTO_GAPS = [0.0125, 0.0115, 0.0138, 0.012];

export const waterStage: StageModule = {
  id: 'm2',
  camera: 'pour',
  titleKey: 'stage.m2.title',
  instrKey: 'stage.m2.instr',
  hintKey: 'stage.m2.hint',
  enter: () => moveCalorimeter('bench'),
  useWaitingFor: () => {
    const weighed = useWeighed('m2');
    useRun((s) => s.hudTick);
    if (weighed) return null;
    return useRun.getState().lab.state.waterMass > 0 ? waitWeigh('m2') : 'wait.pour';
  },
  beforeNext: async () => {
    recordGap();
    // exam mode lets it happen: water near the rim spills while it is stirred
    if (useRun.getState().lab.rimGap() < CONFIG.fillGap.min) addMistake('overfill');
    moveCalorimeter('bench');
    return true;
  },
  autoFill: () => {
    const lab = useRun.getState().lab;
    // a hand never pours quite the same twice: 1.1 cm – 1.4 cm below the rim
    const gap = AUTO_GAPS[lab.state.trial % AUTO_GAPS.length]!;
    lab.pourWater(lab.waterMassForGap(gap) - lab.state.waterMass);
    autoWeigh('m2');
  },
  Panel,
};
