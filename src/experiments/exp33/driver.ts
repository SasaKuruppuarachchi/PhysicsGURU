/**
 * Advances the bridge in fixed steps (BRIDGE_DT, real time: the needle and the cell live in it),
 * lifts the jockey at the end of a tap, and says at once when the needle hits its stop or the
 * jockey slides along the wire (practice mode explains; exam mode only records).
 */
import { BRIDGE_DT, BRIDGE_PARAMS } from '../../sim/bridgeParams';
import { useRun } from './run';
import { CONFIG } from './content';
import { addMistake, notify, useGame } from './game';

/** what the log showed at the last frame */
let seen = { slams: 0, dragCm: 0, cellOn: false };

export function resetWatch(): void {
  const log = useRun.getState().lab.state.log;
  seen = { slams: log.slams, dragCm: log.dragCm, cellOn: false };
}

/** the drag warning was shown during this press */
let dragShown = false;

/** The needle sat still at zero with k₁ closed: the balance point. */
let nullShown = false;
export function resetNullNotice(): void {
  nullShown = false;
}

function watch(): void {
  const lab = useRun.getState().lab;
  const s = lab.state;
  const practice = useGame.getState().mode === 'practice';
  if (s.log.slams > seen.slams) {
    addMistake('galvo_slam');
    if (practice) notify({ icon: '⚠️', lines: [{ key: 'balance.slamNotice' }] });
  }
  if (s.log.dragCm > seen.dragCm) {
    if (s.log.dragCm > BRIDGE_PARAMS.tags.dragCm) addMistake('jockey_dragged');
    if (practice && !dragShown && s.log.dragCm - seen.dragCm > 0) {
      dragShown = true;
      notify({ icon: '✋', lines: [{ key: 'balance.dragNotice' }] });
    }
    seen.dragCm = s.log.dragCm;
  }
  if (!s.pressed) dragShown = false;
  // judged on the stretch k₂ is closed now, so the notice comes while it is closed (the longest
  // stretch stays over the limit after k₂ is opened, which made it fire on every later stage)
  if (!s.k2) seen.cellOn = false;
  else if (s.log.cellOnRun > BRIDGE_PARAMS.tags.cellOnS && !seen.cellOn) {
    seen.cellOn = true;
    addMistake('cell_left_on');
    if (practice) notify({ icon: '🔋', lines: [{ key: 'balance.cellNotice' }] });
  }
  seen.slams = s.log.slams;
  if (
    !nullShown &&
    s.pressed &&
    s.k1 &&
    s.k2 &&
    Math.abs(s.needle) < CONFIG.nullDiv &&
    Math.abs(lab.targetDeflection()) < CONFIG.nullDiv &&
    useGame.getState().stage === 'balance'
  ) {
    nullShown = true;
    notify({ icon: '🎯', cue: 'ok', lines: [{ key: 'balance.nullNotice' }] });
  }
}

/** Real seconds since the last frame; `acc` carries the leftover. */
export function driveFrame(realDelta: number, acc: { v: number }): void {
  const run = useRun.getState();
  const d = Math.min(realDelta, 0.1);
  if (run.tapLeft !== null) {
    const left = run.tapLeft - d;
    if (left <= 0) {
      run.lab.press(false);
      useRun.setState({ tapLeft: null });
    } else useRun.setState({ tapLeft: left });
  }
  if (run.holdFor !== null) useRun.setState({ holdFor: run.holdFor + d });
  if (!run.running) {
    acc.v = 0;
    return;
  }
  acc.v += d;
  let n = Math.floor(acc.v / BRIDGE_DT);
  acc.v -= n * BRIDGE_DT;
  while (n-- > 0) run.lab.step();
  // a "What if…?" is not part of the attempt: no mistakes, no notices
  if (!run.whatIf) watch();
}

/** Run time forward now (auto-fill, tests). */
export function advanceSim(seconds: number): void {
  useRun.getState().lab.advance(seconds);
  watch();
}
