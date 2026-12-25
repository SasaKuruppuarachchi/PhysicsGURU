/**
 * Advances the simulation for the running attempt in fixed steps, and watches for what the
 * student is told about at once: steam leaving the chamber (its end is at 100 °C), the four
 * thermometers turning steady (back to ×1), the generator boiling over, the tank's level falling.
 * Practice mode explains; exam mode only records.
 */
import { DT } from '../../sim/params';
import { SEARLE_PARAMS } from '../../sim/searleParams';
import { createDriver } from '../../engine/driver';
import { useRun } from './run';
import { notify, useGame } from './game';
import { CONFIG } from './content';

// ---------- once-only notices ----------

/** once per occasion: steady, the level falling; once per attempt: venting, boiling over */
let steadyDone = false;
let fallDone = false;
let timeDone = false;
let ventDone = false;
let overDone = false;

export function resetTrialWatch(): void {
  steadyDone = false;
  fallDone = false;
  timeDone = false;
}

export function resetAttemptWatch(): void {
  resetTrialWatch();
  ventDone = false;
  overDone = false;
}

/** The steady notice may come again (the head was changed). */
export function rearmSteady(): void {
  steadyDone = false;
}

function watch(): void {
  const run = useRun.getState();
  if (run.playing) return;
  const lab = run.lab;
  const g = useGame.getState();
  const practice = g.mode === 'practice';

  if (!ventDone && lab.venting) {
    ventDone = true;
    notify({ icon: '💨', cue: 'ok', lines: [{ key: 'steam.ventNotice' }] });
  }
  if (!overDone && lab.state.gen.log.boilOverS > 0) {
    overDone = true;
    if (practice) {
      notify({ icon: '⚠️', lines: [{ key: 'gen.boilOverNotice' }] });
      if (run.speed > 1) useRun.setState({ speed: 1 });
    }
  }
  if (!steadyDone && g.stage === 'steady' && lab.steady) {
    steadyDone = true;
    if (run.speed > 1) useRun.setState({ speed: 1 });
    notify({ icon: '🎯', cue: 'star', lines: [{ key: 'steady.notice' }] });
  }
  if (!timeDone && lab.state.collecting && lab.elapsed >= CONFIG.collectS) {
    timeDone = true;
    if (run.speed > 1) useRun.setState({ speed: 1 });
    notify({
      icon: '⏱',
      cue: 'ok',
      lines: [{ key: 'collect.timeUp', vars: { s: CONFIG.collectS } }],
    });
  }
  const l = lab.state.log;
  if (!fallDone && lab.state.collecting && l.headAtStart !== null && l.headMin !== null) {
    if (l.headAtStart - l.headMin > SEARLE_PARAMS.levelFallTag) {
      fallDone = true;
      if (practice) notify({ icon: '⚠️', lines: [{ key: 'collect.levelFalling' }] });
    }
  }
}

const driver = createDriver({
  step: () => {
    useRun.getState().lab.step();
    return true;
  },
  running: () => useRun.getState().running,
  speed: () => useRun.getState().speed,
  everyFrame: () => watch(),
});

/** Called every frame with the real time since the last frame. */
export const driveFrame = driver.driveFrame;

/** Run simulated time forward (auto-fill), watching as the frames would. */
export function advanceSim(seconds: number): void {
  const n = Math.max(1, Math.round(seconds));
  for (let i = 0; i < n; i++) {
    driver.runSteps(Math.round(Math.min(1, seconds - i) / DT));
    watch();
  }
}
