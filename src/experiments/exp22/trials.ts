/**
 * The repeated readings: the notice between them (what the next u is), and the offer to stop
 * after CONFIG.offerStopAfter readings of the main kind (real in 22(i), virtual in 22(ii)).
 */
import { CONFIG, REAL_U, VIRTUAL_U_I, VIRTUAL_U_II, LENS_AT, MIRROR_X, variant } from './content';
import { LENS_PARAMS as P } from '../../sim/lensParams';
import { askChoice, doneOf, notify, patchProcedure, planned, useGame } from './game';
import { useRun } from './run';
import type { Exp22Trial } from '../../storage/attempt';

let autoRun = false;
export function setAutoRun(on: boolean): void {
  autoRun = on;
}

/** The focal length the suggestions use: the rough one when read, else a lab-book 15 cm. */
export function roughF(g = useGame.getState()): number {
  return g.rough?.value ?? 15;
}

/** The u suggested for the next reading of this kind, cm (whole cm). */
export function suggestedU(kind: Exp22Trial['kind'], g = useGame.getState()): number {
  const n = doneOf(kind, g).length;
  if (kind === 'virtual' && variant() === 'ii') return VIRTUAL_U_II[n % VIRTUAL_U_II.length]!;
  const f = roughF(g);
  // kept on the rule (3 cm spare) even after a misread rough f
  if (kind === 'real')
    return Math.min(Math.round(REAL_U[n % REAL_U.length]! * f), P.ruleCm - LENS_AT - 3);
  // the virtual image is v = uf/(f − u) behind the lens; pin B stands y = x + v in front of the
  // mirror, at 50 − 2x − v on the rule, which must stay on it (3 cm spare): v ≤ v_max, so
  // u ≤ v_max·f/(v_max + f)
  const vMax = LENS_AT - 2 * MIRROR_X - 3;
  const uMax = Math.floor((vMax * f) / (vMax + f));
  return Math.min(Math.round(VIRTUAL_U_I[n % VIRTUAL_U_I.length]! * f), uMax);
}

/** Where the object pin goes for that u, cm on the rule. */
export function suggestedObjectAt(kind: Exp22Trial['kind']): number {
  return LENS_AT + suggestedU(kind);
}

/** The kind whose readings may be cut short. */
export function mainKind(): Exp22Trial['kind'] {
  return variant() === 'i' ? 'real' : 'virtual';
}

export function stopOffered(kind: Exp22Trial['kind']): boolean {
  const g = useGame.getState();
  const n = CONFIG.offerStopAfter;
  return (
    kind === mainKind() &&
    n !== null &&
    doneOf(kind, g).length === n &&
    planned(kind, g) > n &&
    g.procedure.trialsChoice === null
  );
}

/** Ask whether to take the remaining readings; stopping plans only the readings so far. */
export async function offerStop(kind: Exp22Trial['kind']): Promise<void> {
  if (!stopOffered(kind)) return;
  if (autoRun) {
    patchProcedure({ trialsChoice: 'all' });
    return;
  }
  const n = doneOf(kind).length;
  const rest = planned(kind) - n;
  const key = kind === 'real' ? 'trial.stopAskReal' : 'trial.stopAsk';
  // the main button goes on (T25)
  const stop = await askChoice(key, `trial.stop.${kind}`, 'trial.doRest', { n, rest });
  if (!stop) {
    patchProcedure({ trialsChoice: 'all' });
    return;
  }
  patchProcedure(
    kind === 'real'
      ? { trialsChoice: 'stop', plannedReal: n }
      : { trialsChoice: 'stop', plannedVirtual: n },
  );
}

/** Between readings: "Image 2 done · next: object at about 78 cm". */
export function notifyNextTrial(kind: Exp22Trial['kind']): void {
  const done = doneOf(kind).length;
  notify({
    icon: '📍',
    cue: 'star',
    lines: [
      { key: `trial.done.${kind}`, vars: { n: done } },
      { key: 'trial.nextU', vars: { u: suggestedU(kind), at: suggestedObjectAt(kind) } },
    ],
    progress: { done, total: planned(kind) },
  });
}

/** The real images are done: the mirror method next (22(i)). */
export function notifyVirtualNext(): void {
  notify({
    icon: '🪞',
    cue: 'stage',
    lines: [{ key: 'trial.virtualNext', vars: { u: suggestedU('virtual') } }],
  });
}

export const benchNow = () => useRun.getState().bench;
