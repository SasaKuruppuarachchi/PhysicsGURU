/**
 * Advances the potentiometer in fixed steps (POT_DT), lifts the jockey at the end of a tap, and
 * says at once when the needle hits its stop, the jockey slides along the wire, the needle goes
 * the same way at both ends of the wire (no balance), it rests at zero (the balance point), or
 * k₁ has been closed too long (the cell runs down and warms). Practice mode explains; exam mode
 * only records.
 */
import { POT_DT, POT_PARAMS } from '../../sim/potParams';
import { useRun } from './run';
import { CONFIG } from './content';
import { addMistake, notify, useGame } from './game';

/** what the log showed at the last frame */
let seen = { slams: 0, dragCm: 0 };

export function resetWatch(): void {
  const log = useRun.getState().lab.state.log;
  seen = { slams: log.slams, dragCm: log.dragCm };
}

/** the drag warning was shown during this press */
let dragShown = false;

/** once per stage: the balance point, and "no balance on the wire" */
let nullShown = false;
let noneShown = false;
/** once per closing of k₁: "open k₁ for a moment", "left on too long" */
let loadWarned = false;
let loadOver = false;
export function resetNotices(): void {
  nullShown = false;
  noneShown = false;
  loadWarned = false;
  loadOver = false;
}

function watch(): void {
  const run = useRun.getState();
  // a "What if…?" test is not the student's attempt
  if (run.whatIf) return;
  const lab = run.lab;
  const s = lab.state;
  const g = useGame.getState();
  const practice = g.mode === 'practice';
  if (s.log.slams > seen.slams) {
    addMistake('galvo_slam');
    if (practice) notify({ icon: '⚠️', lines: [{ key: 'balance.slamNotice' }] });
  }
  seen.slams = s.log.slams;
  if (s.log.dragCm > seen.dragCm) {
    if (s.log.dragCm > POT_PARAMS.tags.dragCm) addMistake('jockey_dragged');
    if (practice && !dragShown) {
      dragShown = true;
      notify({ icon: '✋', lines: [{ key: 'balance.dragNotice' }] });
    }
    seen.dragCm = s.log.dragCm;
  }
  if (!s.pressed) dragShown = false;
  const loadS = s.log.loadRun;
  if (loadS === 0) {
    loadWarned = false;
    loadOver = false;
  } else if (loadS > POT_PARAMS.tags.loadOnS && !loadOver) {
    loadOver = true;
    addMistake('cell_left_on');
    if (practice) notify({ icon: '🔥', lines: [{ key: 'balance.loadOver' }] });
  } else if (loadS > CONFIG.loadWarnS && !loadWarned && !loadOver) {
    loadWarned = true;
    if (practice) notify({ icon: '⏱️', lines: [{ key: 'balance.loadWarn' }] });
  }
  if (g.stage !== 'balance') return;
  const { A, B } = run.endSides;
  if (!noneShown && A !== 0 && A === B) {
    noneShown = true;
    notify({ icon: '🚫', lines: [{ key: 'balance.noBalance' }, { key: 'balance.noBalanceWhy' }] });
  }
  if (
    !nullShown &&
    s.pressed &&
    s.shortProtect &&
    Math.abs(s.needle) < CONFIG.nullDiv &&
    Math.abs(lab.targetDeflection()) < CONFIG.nullDiv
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
  let n = Math.floor(acc.v / POT_DT);
  acc.v -= n * POT_DT;
  while (n-- > 0) run.lab.step();
  watch();
}

/** Run time forward now (auto-fill, tests), watched every second as frames would. */
export function advanceSim(seconds: number): void {
  const lab = useRun.getState().lab;
  let left = seconds;
  while (left > 1e-9) {
    const d = Math.min(1, left);
    lab.advance(d);
    left -= d;
    watch();
  }
}
