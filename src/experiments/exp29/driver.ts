/**
 * Advances the simulation for the running attempt in fixed steps, with stirrer strokes and the
 * tap water, and watches for what the student is told about at once: nearly at θ₁ in the ice
 * (back to ×1), the steam turning steady, the generator boiling over, "raise the jet now", a
 * drop falling from the jet tip. Practice mode explains; exam mode only records.
 */
import { DT } from '../../sim/params';
import { createDriver } from '../../engine/driver';
import { useRun } from './run';
import { CONFIG } from './content';
import { currentTrial, notify, useGame } from './game';
import { theta1Target, theta2Target } from './targets';
import { thermoTemp } from './truth';

// ---------- the thermometer's trend (is θ₂ still to come?) ----------

let lastThermo = Number.NaN;
let lastT = 0;
let rate = 0;

/** The thermometer is still climbing (°C per simulated second, smoothed over a few seconds). */
export function thermoRising(): boolean {
  return rate > 0.004;
}

function trackTrend(): void {
  const lab = useRun.getState().lab;
  const t = lab.state.t;
  const th = thermoTemp(lab);
  if (!Number.isNaN(lastThermo) && t - lastT >= 0.5) {
    const r = (th - lastThermo) / (t - lastT);
    rate += (r - rate) * Math.min(1, (t - lastT) / 3);
    lastThermo = th;
    lastT = t;
  } else if (Number.isNaN(lastThermo) || t < lastT) {
    lastThermo = th;
    lastT = t;
    rate = 0;
  }
}

// ---------- once-only notices ----------

/** once per trial: nearly θ₁, raise the jet, boiling over; once per attempt: steam steady */
let nearDone = false;
let stopDone = false;
let pastDone = false;
let overDone = false;
let steadyDone = false;
let dropsSeen = 0;

export function resetTrialWatch(): void {
  nearDone = false;
  stopDone = false;
  pastDone = false;
  overDone = false;
  dropsSeen = useRun.getState().lab.state.log.dropsIn;
}

export function resetAttemptWatch(): void {
  resetTrialWatch();
  steadyDone = false;
  lastThermo = Number.NaN;
  rate = 0;
}

function watch(): void {
  const run = useRun.getState();
  if (run.script) return;
  const lab = run.lab;
  const g = useGame.getState();
  const practice = g.mode === 'practice';
  trackTrend();

  if (!steadyDone && lab.steady) {
    steadyDone = true;
    notify({ icon: '💨', cue: 'ok', lines: [{ key: 'gen.steadyNotice' }] });
  }
  if (!overDone && lab.boilingOver) {
    overDone = true;
    if (practice) {
      notify({ icon: '⚠️', lines: [{ key: 'gen.boilOverNotice' }] });
      if (run.speed > 1) useRun.setState({ speed: 1 });
    }
  }
  const drops = lab.state.log.dropsIn;
  if (drops > dropsSeen) {
    dropsSeen = drops;
    if (practice) useGame.setState({ feedback: { key: 'steam.dropFell', tone: 'warn' } });
  }

  // in the ice: about 1 °C before θ₁, back to ×1 (and say so)
  if (!nearDone && g.stage === 'cool' && run.calAt === 'ice' && run.speed > 1) {
    const target = theta1Target();
    if (target !== null && thermoTemp(lab) - target <= CONFIG.nearTarget) {
      nearDone = true;
      useRun.setState({ speed: 1 });
      notify({ icon: '🎯', cue: 'ok', lines: [{ key: 'cool.nearNotice' }] });
    }
  }

  // steaming: the thermometer nearly at θ₂'s target (the top layer and the lag carry it on)
  if (!stopDone && g.stage === 'steam' && lab.steaming && !currentTrial(g).theta2) {
    const target = theta2Target();
    if (target !== null && thermoTemp(lab) >= target - CONFIG.stopAhead) {
      stopDone = true;
      if (practice) notify({ icon: '🎯', cue: 'ok', lines: [{ key: 'steam.stopNotice' }] });
    }
  }
  // and past it with the jet still in: say so again, with a sound (teen tester round 11)
  if (!pastDone && g.stage === 'steam' && lab.steaming && !currentTrial(g).theta2) {
    const target = theta2Target();
    if (target !== null && thermoTemp(lab) > target + CONFIG.targetTol) {
      pastDone = true;
      if (practice) notify({ icon: '⚠️', cue: 'stage', lines: [{ key: 'steam.past' }] });
    }
  }
}

function stepOnce(): boolean {
  const run = useRun.getState();
  const lab = run.lab;
  if (run.script) {
    run.script(lab);
    lab.step();
    return true;
  }
  // while time runs fast the stirrer keeps going by itself: a student cannot tap fast enough
  const wet = lab.state.waterMass > 0 && (run.calAt === 'ice' || run.calAt === 'jacket');
  const stirring = (run.speed > 1 && wet) || lab.state.t < run.stirUntil;
  if (stirring && lab.state.t - lab.state.lastStirT >= CONFIG.strokeEvery) lab.stir();
  lab.step();
  return true;
}

const driver = createDriver({
  step: stepOnce,
  running: () => useRun.getState().running,
  speed: () => useRun.getState().speed,
  everyFrame: (d) => {
    watch();
    const run = useRun.getState();
    if (run.pouring && run.calAt === 'bench') run.lab.pourWater(CONFIG.pourRate * d);
  },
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
