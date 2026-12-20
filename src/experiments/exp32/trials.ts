/**
 * The repeated readings (six points): the notice between them with the current to aim for next,
 * and the offer to go to the graph after CONFIG.offerSkipAfter points.
 */
import { VI_PARAMS } from '../../sim/viParams';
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

/** Between points: "Point n on the graph · next aim for about I + 25 mA". */
export function notifyNextTrial(done: number): void {
  const last = doneReadings().at(-1);
  const lines: { key: string; vars?: Record<string, string | number> }[] = [
    { key: 'trial.done', vars: { n: done } },
  ];
  if (last)
    lines.push({
      key: 'trial.aim',
      vars: { i: Math.round(last.I), next: Math.round(last.I + VI_PARAMS.tags.stepMA) },
    });
  notify({ icon: '📍', cue: 'star', lines, progress: { done, total: plannedTrials() } });
}
