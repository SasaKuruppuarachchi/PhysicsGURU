/**
 * The repeated balances (one for each R′): the notice between them, the estimate of R after the
 * first one, and the offer to go to the graph after CONFIG.offerSkipAfter points.
 */
import { singleR } from '../../sim/bridgeCalc';
import { CONFIG } from './content';
import { askChoice, doneReadings, notify, patchProcedure, plannedTrials, useGame } from './game';

let autoRun = false;
export function setAutoRun(on: boolean): void {
  autoRun = on;
}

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

/** Ask whether to take the remaining points; stopping plans only the points taken so far. */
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
}

/** Between balances: "Point n on the graph · now a new R′" (with R estimated after the first). */
export function notifyNextTrial(done: number): void {
  const r = doneReadings();
  const first = r[0];
  const lines: { key: string; vars?: Record<string, string | number> }[] = [
    { key: 'trial.done', vars: { n: done } },
  ];
  if (done === 1 && first)
    lines.push({ key: 'trial.estimate', vars: { r: singleR(first).toFixed(1) } });
  else lines.push({ key: 'trial.starting', vars: { n: done + 1 } });
  notify({ icon: '📍', cue: 'star', lines, progress: { done, total: plannedTrials() } });
}
