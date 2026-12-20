import type { StageModule } from '../../../engine/stages';
import { touch, useRun } from '../run';
import { currentTrial, patchTrial, useGame } from '../game';
import { useExpT } from '../i18n';
import { JockeyStrip, KeySwitch } from '../../../ui/circuit';
import { moveLifted, setK1, setK2, tapHere, wireDown, wireMove, wireUp } from '../actions';
import { balanceIdeal } from '../../../sim/bridgeProcedure';
import { readingGood, submitBalance, thermoReading } from '../readings';
import { BathControls, BathReadout } from './bathControls';
import { offerStop } from '../trials';

/** Practice: clear this point's l and θ and read again (the mistake stays recorded). */
function readAgain(): void {
  patchTrial({ l: null, theta: null });
  useGame.setState({ feedback: null });
}

export function openBalanceReading(): void {
  useGame.setState({ reading: { kind: 'balance' } });
}

function Panel() {
  const et = useExpT();
  useRun((s) => s.ver);
  useRun((s) => s.hudTick);
  const s = useRun.getState().lab.state;
  const l = useGame((g) => currentTrial(g).l);
  const theta = useGame((g) => currentTrial(g).theta);
  const R = useGame((g) => currentTrial(g).R);
  const practice = useGame((g) => g.mode === 'practice');
  const good = useGame((g) => readingGood(currentTrial(g)));
  return (
    <div className="balance-panel">
      <p className="muted small">R = {R.toFixed(0)} Ω</p>
      <div className="row key-row">
        <KeySwitch
          name="k₂"
          closed={s.k2}
          onToggle={() => setK2(!s.k2)}
          openWord={et('key.open')}
          closedWord={et('key.closed')}
          testId="key-k2"
          notes={{ open: et('key.k2Off'), closed: et('key.k2On') }}
        />
        <KeySwitch
          name="k₁"
          closed={s.k1}
          onToggle={() => setK1(!s.k1)}
          openWord={et('key.open')}
          closedWord={et('key.closed')}
          testId="key-k1"
          notes={{ open: et('key.k1Off'), closed: et('key.k1On') }}
        />
      </div>
      <JockeyStrip
        x={s.x}
        pressed={s.pressed}
        onDown={wireDown}
        onMove={wireMove}
        onUp={wireUp}
        onNudge={(dx) => moveLifted(s.x + dx)}
        onTap={tapHere}
        labels={{
          strip: et('jockey.strip'),
          tap: et('jockey.tap'),
          left: et('jockey.left'),
          right: et('jockey.right'),
          fineLeft: et('jockey.fineLeft'),
          fineRight: et('jockey.fineRight'),
          down: et('jockey.down'),
          up: et('jockey.up'),
        }}
      />
      {l && theta ? (
        <p data-testid="l-recorded">
          <span className="done-tag" aria-hidden>
            ✓
          </span>{' '}
          l = {l.value.toFixed(1)} cm · θ = {theta.value.toFixed(1)} °C {good ? '✓' : '⚠'}
          {practice && !good && (
            <button className="btn" data-testid="read-again" onClick={readAgain}>
              ↺ {et('balance.readAgain')}
            </button>
          )}
        </p>
      ) : (
        <button className="btn primary" data-testid="read-l" onClick={openBalanceReading}>
          📏 {et('balance.readLTheta')}
        </button>
      )}
      <div className="card bath-mini">
        <BathReadout />
        <BathControls speedOk={false} />
      </div>
    </div>
  );
}

export const balanceStage: StageModule = {
  id: 'balance',
  camera: 'wire',
  titleKey: 'stage.balance.title',
  instrKey: 'stage.balance.instr',
  hintKey: 'stage.balance.hint',
  useWaitingFor: () => {
    const t = useGame((g) => currentTrial(g));
    return t.l && t.theta ? null : 'wait.balance';
  },
  beforeNext: async () => {
    const lab = useRun.getState().lab;
    if (lab.state.k2 && useGame.getState().mode === 'practice') {
      useGame.setState({ feedback: { key: 'balance.openK2', tone: 'warn' } });
      return false;
    }
    lab.press(false);
    await offerStop();
    return true;
  },
  autoFill: () => {
    const lab = useRun.getState().lab;
    const l = balanceIdeal(lab);
    touch();
    if (l !== null) submitBalance(l, thermoReading());
  },
  Panel,
};
