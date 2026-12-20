import type { StageModule } from '../../../engine/stages';
import { touch, useRun } from '../run';
import { currentTrial, patchTrial, useGame } from '../game';
import { useExpT } from '../i18n';
import { JockeyStrip, KeySwitch } from '../../../ui/circuit';
import {
  moveLifted,
  setDriverKey,
  setQ,
  setShort,
  tapHere,
  wireDown,
  wireMove,
  wireUp,
} from '../actions';
import { balanceIdeal } from '../../../sim/potProcedure';
import { qNow, readingGood, submitBalance } from '../readings';
import { offerStop } from '../trials';
import { CONFIG } from '../content';

/** Practice: clear this balance's l and read again (the mistake stays recorded). */
function readAgain(): void {
  patchTrial({ l: null });
  useGame.setState({ feedback: null });
}

export function openBalanceReading(): void {
  useGame.setState({ reading: { kind: 'balance' } });
}

/** The two-way key: two buttons, the state in a word and the pressed outline. */
function QSwitch() {
  const et = useExpT();
  useRun((s) => s.ver);
  const q = qNow();
  return (
    <div className="q-switch" role="group" aria-label={et('q.label')}>
      <span className="q-name">Q</span>
      {(['C', 'D'] as const).map((side) => (
        <button
          key={side}
          className="btn"
          aria-pressed={q === side}
          data-testid={`q-${side}`}
          onClick={() => setQ(side)}
        >
          {q === side ? '●' : '○'} {et(`q.${side}`)}
        </button>
      ))}
    </div>
  );
}

function Panel() {
  const et = useExpT();
  useRun((s) => s.ver);
  useRun((s) => s.hudTick);
  const lab = useRun.getState().lab;
  const s = lab.state;
  const t = useGame((g) => currentTrial(g));
  const practice = useGame((g) => g.mode === 'practice');
  const good = useGame((g) => readingGood(currentTrial(g)));
  return (
    <div className="balance-panel">
      <p className="balance-target" data-testid="balance-target">
        {et(`target.${t.method}${t.q}`)}
        {t.method === 'g' && <> · R₀ = {s.seriesR} Ω</>}
      </p>
      <div className="row key-row">
        <KeySwitch
          name="k₁"
          closed={s.driverKey}
          onToggle={() => setDriverKey(!s.driverKey)}
          openWord={et('key.open')}
          closedWord={et('key.closed')}
          testId="key-k1"
          notes={{ open: et('key.k1Off'), closed: et('key.k1On') }}
        />
        <KeySwitch
          name="k₂"
          closed={s.shortProtect}
          onToggle={() => setShort(!s.shortProtect)}
          openWord={et('key.open')}
          closedWord={et('key.closed')}
          testId="key-k2"
          notes={{ open: et('key.k2Off'), closed: et('key.k2On') }}
        />
      </div>
      <QSwitch />
      <JockeyStrip
        x={s.x}
        pressed={s.pressed}
        length={lab.wireCm}
        rows={4}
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
      {t.l ? (
        <p data-testid="l-recorded">
          {good && (
            <span className="done-tag" aria-hidden>
              ✓
            </span>
          )}{' '}
          l = {t.l.value.toFixed(1)} cm {good ? '✓' : '⚠'}
          {practice && !good && (
            <button className="btn" data-testid="read-again" onClick={readAgain}>
              ↺ {et('balance.readAgain')}
            </button>
          )}
        </p>
      ) : (
        <button className="btn primary" data-testid="read-l" onClick={openBalanceReading}>
          📏 {et('balance.readL')}
        </button>
      )}
    </div>
  );
}

export const balanceStage: StageModule = {
  id: 'balance',
  camera: 'wire',
  sheet: 'mid',
  titleKey: 'stage.balance.title',
  instrKey: 'stage.balance.instr',
  hintKey: 'stage.balance.hint',
  useWaitingFor: () => {
    const t = useGame((g) => currentTrial(g));
    return t.l ? null : 'wait.balance';
  },
  beforeNext: async () => {
    const lab = useRun.getState().lab;
    const practice = useGame.getState().mode === 'practice';
    const t = currentTrial();
    // practice: a length far from the balance point is read again, not taken into the graph (T24)
    if (practice && t.l && Math.abs(t.l.truth - t.l.balance) > CONFIG.redoFromCm) {
      useGame.setState({ feedback: { key: 'balance.farOff', tone: 'warn' } });
      return false;
    }
    if (lab.state.shortProtect && practice) {
      useGame.setState({ feedback: { key: 'balance.openK2', tone: 'warn' } });
      return false;
    }
    lab.press(false);
    await offerStop();
    return true;
  },
  autoFill: () => {
    const lab = useRun.getState().lab;
    lab.setDriverKey(true);
    lab.setQ(currentTrial().q);
    const l = balanceIdeal(lab);
    touch();
    if (l !== null) submitBalance(l);
  },
  Panel,
};
