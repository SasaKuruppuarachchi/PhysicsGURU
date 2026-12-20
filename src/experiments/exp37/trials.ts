/**
 * The repeated balances: the notice between them (what the next R is), and the offer to stop
 * after CONFIG.offerStopAfter readings.
 */
import { CONFIG, R_PLAN } from './content';
import {
  askChoice,
  doneReadings,
  notify,
  patchProcedure,
  plannedTrials,
  usedR,
  useGame,
} from './game';

let autoRun = false;
export function setAutoRun(on: boolean): void {
  autoRun = on;
}

/** The R suggested for the next balance: the first of the sheet's not yet used. */
export function suggestedR(g = useGame.getState()): number {
  const used = usedR(g);
  return R_PLAN.find((r) => !used.includes(r)) ?? R_PLAN[R_PLAN.length - 1]!;
}

export function stopOffered(): boolean {
  const g = useGame.getState();
  const n = CONFIG.offerStopAfter;
  return (
    n !== null &&
    doneReadings(g).length === n &&
    g.procedure.planned > n &&
    g.procedure.trialsChoice === null
  );
}

/** Ask whether to take the remaining readings; stopping plans only the readings so far. */
export async function offerStop(): Promise<void> {
  if (!stopOffered()) return;
  if (autoRun) {
    patchProcedure({ trialsChoice: 'all' });
    return;
  }
  const n = doneReadings().length;
  const used = usedR();
  const rest = R_PLAN.filter((r) => !used.includes(r)).join(', ');
  // the main button goes on to the table (T25)
  const stop = await askChoice('trial.stopAsk', 'trial.stop', 'trial.doRest', { n, rest });
  if (!stop) {
    patchProcedure({ trialsChoice: 'all' });
    return;
  }
  patchProcedure({ trialsChoice: 'stop', planned: n });
}

/** Between balances: "Balance n done · next: R = 15 Ω". */
export function notifyNextTrial(done: number): void {
  notify({
    icon: '📍',
    cue: 'star',
    lines: [
      { key: 'trial.done', vars: { n: done } },
      { key: 'trial.nextR', vars: { r: suggestedR() } },
    ],
    progress: { done, total: plannedTrials() },
  });
}
