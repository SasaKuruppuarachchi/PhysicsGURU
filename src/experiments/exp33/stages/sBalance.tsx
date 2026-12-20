import type { StageModule } from '../../../engine/stages';
import { touch, useRun } from '../run';
import { currentTrial, useGame } from '../game';
import { useExpT } from '../i18n';
import { JockeyStrip, KeySwitch } from '../../../ui/circuit';
import { moveLifted, setK1, setK2, tapHere, wireDown, wireMove, wireUp } from '../actions';
import { balanceIdeal } from '../../../sim/bridgeProcedure';
import { submitLength } from '../readings';
import { offerStop } from '../trials';

export function openLengthReading(): void {
  useGame.setState({ reading: { kind: 'length' } });
}

function Panel() {
  const et = useExpT();
  useRun((s) => s.ver);
  useRun((s) => s.hudTick);
  const s = useRun.getState().lab.state;
  const l = useGame((g) => currentTrial(g).l);
  const Rp = useGame((g) => currentTrial(g).Rp);
  return (
    <div className="balance-panel">
      <p className="muted small">R′ = {Rp.toFixed(1)} Ω</p>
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
      {l ? (
        <p data-testid="l-recorded">
          <span className="done-tag" aria-hidden>
            ✓
          </span>{' '}
          l = {l.value.toFixed(1)} cm
        </p>
      ) : (
        <button className="btn primary" data-testid="read-l" onClick={openLengthReading}>
          📏 {et('balance.readL')}
        </button>
      )}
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
    const l = useGame((g) => currentTrial(g).l);
    return l ? null : 'wait.balance';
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
    if (l !== null) submitLength(l);
  },
  Panel,
};
