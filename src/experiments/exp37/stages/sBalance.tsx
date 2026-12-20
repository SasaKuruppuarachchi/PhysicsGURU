import type { StageModule } from '../../../engine/stages';
import { touch, useRun } from '../run';
import { currentTrial, patchTrial, useGame } from '../game';
import { useExpT } from '../i18n';
import { JockeyStrip, KeySwitch } from '../../../ui/circuit';
import {
  loadOn,
  moveLifted,
  setDriverKey,
  setLoad,
  setShort,
  tapHere,
  wireDown,
  wireMove,
  wireUp,
} from '../actions';
import { balanceIdeal } from '../../../sim/potProcedure';
import { readingGood, submitBalance } from '../readings';
import { offerStop } from '../trials';
import { CONFIG } from '../content';
import { POT_PARAMS } from '../../../sim/potParams';

/** Practice: clear this balance's l and read again (the mistake stays recorded). */
function readAgain(): void {
  patchTrial({ l: null });
  useGame.setState({ feedback: null });
}

export function openBalanceReading(): void {
  useGame.setState({ reading: { kind: 'balance' } });
}

/** How long k₁ has been closed, in words and a bar (not by colour alone). The compact chip sits
 * beside the galvanometer, in view while the student taps (teen tester round 7). */
export function LoadTimer({ compact = false }: { compact?: boolean }) {
  const et = useExpT();
  useRun((s) => s.hudTick);
  const secs = useRun.getState().lab.state.log.loadRun;
  if (secs <= 0) return null;
  const max = POT_PARAMS.tags.loadOnS;
  const over = secs > max;
  const warn = secs > CONFIG.loadWarnS;
  return (
    <p
      className={'load-timer' + (warn ? ' warn' : '') + (compact ? ' load-chip' : '')}
      data-testid={compact ? 'load-chip' : 'load-timer'}
    >
      <span aria-hidden>{over ? '🔥' : warn ? '⚠' : '⏱'}</span>{' '}
      {compact && !over
        ? et('balance.loadChip', { s: Math.floor(secs) })
        : et(over ? 'balance.loadTimeOver' : 'balance.loadTime', { s: Math.floor(secs), max })}
      <span className="load-bar" aria-hidden>
        <span style={{ width: `${Math.min(100, (secs / max) * 100)}%` }} />
      </span>
    </p>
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
        {et('target', { r: lab.boxR() })}
      </p>
      <div className="row key-row">
        <KeySwitch
          name="k₃"
          closed={s.driverKey}
          onToggle={() => setDriverKey(!s.driverKey)}
          openWord={et('key.open')}
          closedWord={et('key.closed')}
          testId="key-k3"
          notes={{ open: et('key.k3Off'), closed: et('key.k3On') }}
        />
        <KeySwitch
          name="k₁"
          closed={loadOn()}
          onToggle={() => setLoad(!loadOn())}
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
    if (loadOn() && practice) {
      useGame.setState({ feedback: { key: 'balance.openK1', tone: 'warn' } });
      return false;
    }
    lab.press(false);
    await offerStop();
    return true;
  },
  autoFill: () => {
    const lab = useRun.getState().lab;
    lab.setDriverKey(true);
    lab.setLoad(true);
    const l = balanceIdeal(lab);
    useRun.setState({ lastTouchLoad: true });
    touch();
    if (l !== null) submitBalance(l);
    lab.setLoad(false);
    touch();
  },
  Panel,
};
