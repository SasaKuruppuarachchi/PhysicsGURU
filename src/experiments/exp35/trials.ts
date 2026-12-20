/**
 * The repeated balances: the notice between them (what the next one is), and the offer to stop
 * the graph method's pairs after CONFIG.offerStopAfterPairs.
 */
import { CONFIG, R0_PLAN } from './content';
import { askChoice, pairs, patchProcedure, plan, notify, plannedTrials, useGame } from './game';

let autoRun = false;
export function setAutoRun(on: boolean): void {
  autoRun = on;
}

/** The graph method's pairs finished so far. */
export function pairsDone(g = useGame.getState()): number {
  return pairs(g).length;
}

export function stopOffered(): boolean {
  const g = useGame.getState();
  const n = CONFIG.offerStopAfterPairs;
  return (
    n !== null &&
    pairsDone(g) === n &&
    g.procedure.pairs > n &&
    g.procedure.trialsChoice === null &&
    g.readings.trials.length === 4 + 2 * n
  );
}

/** Ask whether to take the remaining pairs; stopping plans only the pairs so far. */
export async function offerStop(): Promise<void> {
  if (!stopOffered()) return;
  if (autoRun) {
    patchProcedure({ trialsChoice: 'all' });
    return;
  }
  const n = pairsDone();
  const rest = R0_PLAN.slice(n).join(', ');
  const all = await askChoice('trial.stopAsk', 'trial.doRest', 'trial.stop', { n, rest });
  if (all) {
    patchProcedure({ trialsChoice: 'all' });
    return;
  }
  patchProcedure({ trialsChoice: 'stop', pairs: n });
}

/** Between balances: "Balance n done · next: Q to D, the Daniell cell". */
export function notifyNextTrial(done: number): void {
  const next = plan()[done]!;
  const prev = plan()[done - 1]!;
  const lines: { key: string; vars?: Record<string, string | number> }[] = [
    { key: 'trial.done', vars: { n: done } },
  ];
  if (next.method !== prev.method) lines.push({ key: `trial.method.${next.method}` });
  else if (next.method === 'g' && next.q === 'C')
    lines.push({ key: 'trial.nextPair', vars: { n: pairsDone() + 1 } });
  else lines.push({ key: `trial.next.${next.method}${next.q}` });
  notify({ icon: '📍', cue: 'star', lines, progress: { done, total: plannedTrials() } });
}
