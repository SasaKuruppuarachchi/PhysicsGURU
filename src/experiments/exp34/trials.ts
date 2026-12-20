/**
 * The repeated balances (one for each temperature on the way up and down): the notice between
 * them, the estimate of the coil after the first one, and the offer to stop the falling readings
 * after CONFIG.offerSkipAfter points.
 */
import { rTheta } from '../../sim/alphaCalc';
import { CONFIG, PLAN } from './content';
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

/** Ask whether to take the remaining falling points; stopping plans only the points so far. */
export async function offerStop(): Promise<void> {
  if (!stopOffered()) return;
  if (autoRun) {
    patchProcedure({ trialsChoice: 'all' });
    return;
  }
  const n = useGame.getState().readings.trials.length;
  const rest = PLAN.slice(n)
    .map((p) => p.target)
    .join(', ');
  const all = await askChoice('trial.stopAsk', 'trial.doRest', 'trial.stop', { n, rest });
  if (all) {
    patchProcedure({ trialsChoice: 'all' });
    return;
  }
  patchProcedure({ trialsChoice: 'stop', trials: n });
}

/** Between balances: "Point n done · now heat to 40 °C" (with Rθ at the room after the first). */
export function notifyNextTrial(done: number): void {
  const r = doneReadings();
  const first = r[0];
  const next = PLAN[done]!;
  const lines: { key: string; vars?: Record<string, string | number> }[] = [
    { key: 'trial.done', vars: { n: done } },
  ];
  if (done === 1 && first?.l)
    lines.push({ key: 'trial.estimate', vars: { r: rTheta(first.R, first.l.value).toFixed(1) } });
  const prev = PLAN[done - 1]!;
  const key =
    next.dir === 'up' ? 'trial.heatTo' : prev.dir === 'up' ? 'trial.overTop' : 'trial.coolTo';
  lines.push({ key, vars: { t: next.target ?? 0 } });
  notify({ icon: '📍', cue: 'star', lines, progress: { done, total: plannedTrials() } });
}
