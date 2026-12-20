import type { StageModule } from '../../../engine/stages';
import { runSteam } from '../../../sim/steamProcedure';
import { STEAM_PARAMS } from '../../../sim/steamParams';
import { useRun } from '../run';
import { currentTrial, useGame } from '../game';
import { CONFIG } from '../content';
import { useExpT } from '../i18n';
import { thermoTemp } from '../truth';
import { theta2Target } from '../targets';
import { FlameControls, StirAndSpeed, SteamStatus } from './controls';

const lab = () => useRun.getState().lab;
const touch = () => useRun.setState({ hudTick: useRun.getState().hudTick + 1e-6 });

export function moveJet(d: number): void {
  lab().setJet(lab().state.jet + d);
  touch();
}
export function raiseJet(): void {
  lab().setJet(STEAM_PARAMS.jetStart);
  touch();
}
export function wipeTip(): void {
  lab().wipe();
  const g = useGame.getState();
  if (g.feedback?.key === 'steam.dropFell') useGame.setState({ feedback: null });
  touch();
}

/** Lower or raise the jet on its clamp, fine and coarse; take it right away to stop. */
function JetControls() {
  const et = useExpT();
  const { fine, coarse } = CONFIG.jetStep;
  const steps = [-coarse, -fine, fine, coarse];
  return (
    <div className="row limb-row" role="group" aria-label={et('jet.label')}>
      <span className="limb-name" aria-hidden>
        💨
      </span>
      {steps.map((d) => (
        <button
          key={d}
          className="btn"
          data-testid={`jet-${d > 0 ? 'up' : 'down'}${Math.abs(d) > fine ? 'Coarse' : 'Fine'}`}
          aria-label={et(d > 0 ? 'jet.up' : 'jet.down', { d: Math.round(Math.abs(d) * 1000) })}
          title={et(d > 0 ? 'jet.up' : 'jet.down', { d: Math.round(Math.abs(d) * 1000) })}
          onClick={() => moveJet(d)}
        >
          {d > 0 ? (d > fine ? '⏫' : '🔼') : d < -fine ? '⏬' : '🔽'}
        </button>
      ))}
    </div>
  );
}

/** Where the jet tip is, in words with an arrow (never colour alone). */
export function JetLine() {
  const et = useExpT();
  useRun((s) => s.hudTick);
  const l = lab();
  const zone = l.jetZone();
  const mm = Math.round(l.state.jet * 1000);
  if (zone === 'surface')
    return (
      <p data-testid="jet-ok">
        <span className="done-tag" aria-hidden>
          ✓
        </span>{' '}
        {et('jet.surface', { d: mm })}
      </p>
    );
  return (
    <p className="bath-warn" data-testid={`jet-${zone}`} role="status">
      {zone === 'under' ? '⬆️' : '⬇️'} {et(`jet.${zone}`, { d: Math.abs(mm) })}
    </p>
  );
}

/** The drop on the jet tip: none, small, about to fall; and the wipe button. */
function WipeRow() {
  const et = useExpT();
  useRun((s) => s.hudTick);
  const share = lab().state.drop / STEAM_PARAMS.dropGrams;
  const key = share < 0.15 ? 'drop.none' : share < 0.7 ? 'drop.small' : 'drop.big';
  return (
    <div className="row wipe-row">
      <button className="btn" data-testid="wipe" onClick={wipeTip}>
        🧻 {et('steam.wipe')}
      </button>
      <span data-testid="drop-state" data-share={share.toFixed(2)}>
        {key === 'drop.big' ? '⚠ ' : ''}
        {et(key)}
      </span>
    </div>
  );
}

function Panel() {
  const et = useExpT();
  const practice = useGame((s) => s.mode === 'practice');
  useRun((s) => s.hudTick);
  const l = lab();
  const started = l.state.log.steamStartT !== null;
  const target = theta2Target();
  const past = l.steaming && target !== null && thermoTemp(l) > target + CONFIG.targetTol;
  const stopped = started && !l.steaming;
  return (
    <div className="stack">
      {/* first in the panel, so it is in view in the half-open sheet (teen tester round 11) */}
      {past && (
        <p className="bath-warn" data-testid="steam-past" role="status">
          ⚠️ <strong>{et('steam.past')}</strong>
        </p>
      )}
      {practice && target !== null && (
        <p className="muted" data-testid="theta2-target">
          {et('steam.target', { t: target.toFixed(1) })}
        </p>
      )}
      {stopped ? (
        <p data-testid="steam-stopped">
          <span className="done-tag" aria-hidden>
            ✓
          </span>{' '}
          {et('steam.stopped')}
        </p>
      ) : (
        <>
          <JetControls />
          <JetLine />
          {started && (
            <button className="btn primary" data-testid="raise-jet" onClick={raiseJet}>
              ⏏ {et('steam.raise')}
            </button>
          )}
        </>
      )}
      <WipeRow />
      <div className="row">
        <StirAndSpeed speedOk={false} />
      </div>
      <SteamStatus />
      <FlameControls />
    </div>
  );
}

export const steamStage: StageModule = {
  id: 'steam',
  camera: 'jet',
  sheet: 'mid',
  titleKey: 'stage.steam.title',
  instrKey: 'stage.steam.instr',
  hintKey: 'stage.steam.hint',
  useWaitingFor: () => {
    useRun((s) => s.hudTick);
    const done = useGame((s) => currentTrial(s).theta2 !== null);
    const l = lab();
    if (done) return null;
    if (l.state.log.steamStartT === null)
      return l.jetZone() === 'surface' ? 'wait.steamOn' : 'wait.lowerJet';
    return l.steaming ? 'wait.raise' : null;
  },
  beforeNext: async () => {
    raiseJet();
    useRun.setState({ stirUntil: -1 });
    return true;
  },
  autoFill: () => {
    const l = lab();
    const target = theta2Target() ?? l.hidden.roomTemp + CONFIG.endAbove;
    l.wipe();
    l.setJet(0.003);
    for (let i = 0; i < 4000 && thermoTemp(l) < target - 0.3; i++) runSteam(l, 0.5, 2, 8);
    raiseJet();
  },
  Panel,
};
