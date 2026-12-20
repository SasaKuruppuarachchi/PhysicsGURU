/**
 * The repeated trials: the notice between them, and the offer to stop after
 * CONFIG.offerSkipAfter trials (the later ones repeat the same steps).
 */
import { CONFIG } from './content';
import { askChoice, notify, patchProcedure, plannedTrials, useGame } from './game';

/** True while "skip to" runs the stages by auto-fill (debug, tests): it does every trial. */
let autoRun = false;
export function setAutoRun(on: boolean): void {
  autoRun = on;
}

/** The offer is due now: that many trials are done and more are planned, not asked yet. */
export function stopOffered(): boolean {
  const g = useGame.getState();
  const n = g.readings.trials.length;
  return (
    CONFIG.offerSkipAfter !== null &&
    n === CONFIG.offerSkipAfter &&
    plannedTrials(g) > n &&
    g.procedure.trialsChoice === null
  );
}

/** Ask whether to do the remaining trials; stopping plans only the trials done so far. */
export async function offerStop(): Promise<void> {
  if (!stopOffered()) return;
  if (autoRun) {
    patchProcedure({ trialsChoice: 'all' });
    return;
  }
  const n = useGame.getState().readings.trials.length;
  const vars = { n, from: n + 1, to: plannedTrials() };
  const all = await askChoice('trial.stopAsk', 'trial.doRest', 'trial.stop', vars);
  if (all) {
    patchProcedure({ trialsChoice: 'all' });
    return;
  }
  patchProcedure({ trialsChoice: 'stop', trials: n });
  notify({
    icon: '🧮',
    cue: 'star',
    lines: [
      { key: 'trial.done', vars: { n } },
      { key: 'trial.toCalc', vars: { n } },
    ],
    progress: { done: n, total: n },
  });
}

/** Between trials: "Trial n done · Starting trial n + 1". */
export function notifyNextTrial(done: number): void {
  notify({
    icon: '✅',
    cue: 'star',
    lines: [
      { key: 'trial.done', vars: { n: done } },
      { key: 'trial.starting', vars: { n: done + 1 } },
      // a new level gives a new flow and new temperatures: k must come out the same
      {
        key: 'trial.newHead',
        vars: { h: (CONFIG.heads[done % CONFIG.heads.length]! * 100).toFixed(1) },
      },
    ],
    progress: { done, total: plannedTrials() },
  });
}
