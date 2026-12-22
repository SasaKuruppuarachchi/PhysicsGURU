/**
 * Sends finished practicals to the class teacher, only for a student who switched sharing on
 * (D79): from the time the student chose, each one once. Without that switch it does nothing and
 * asks nothing from the network.
 */
import { listAttempts } from '../storage/db';
import { toResults } from '../progress/fromAttempt';
import { ASK_LIMITS } from './shared';
import { api, apiMe, useAsk } from './store';

/** On this device: attempt id → the account it was sent from (a phone may have two students). */
const SENT = 'pg.ask.sent';

function sent(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(SENT) ?? '{}') as Record<string, string>;
  } catch {
    return {};
  }
}
function keep(m: Record<string, string>): void {
  try {
    localStorage.setItem(SENT, JSON.stringify(m));
  } catch {
    // not remembered: it is sent again and stored once
  }
}

/** Sharing was switched off (the server deleted its copy): a later "on" starts afresh. */
export function forgetSent(uid: string): void {
  keep(Object.fromEntries(Object.entries(sent()).filter(([, u]) => u !== uid)));
}

let running: Promise<void> | null = null;

async function send(): Promise<void> {
  const me = useAsk.getState().me;
  if (!me?.canAsk || !me.shareFrom) return;
  const done = sent();
  const from = me.shareFrom;
  const list = toResults(await listAttempts()).filter((r) => r.finishedAt >= from && !done[r.id]);
  for (let i = 0; i < list.length; i += ASK_LIMITS.resultsPerCall) {
    const part = list.slice(i, i + ASK_LIMITS.resultsPerCall);
    await api('results', { results: part });
    for (const r of part) done[r.id] = me.id;
    keep(done);
  }
}

/** Send what is waiting; without a connection it goes the next time. */
export function syncResults(): Promise<void> {
  running ??= send()
    .catch(() => undefined)
    .finally(() => {
      running = null;
    });
  return running;
}

/** After a practical, and when the app starts: only on a device where somebody shares. */
export async function syncIfSharing(): Promise<void> {
  if (!localStorage.getItem(SHARING)) return;
  try {
    await apiMe('me');
    await syncResults();
  } catch {
    // offline: next time
  }
}
const SHARING = 'pg.ask.sharing';

useAsk.subscribe((s, prev) => {
  if (s.me === prev.me || s.me === undefined) return;
  try {
    if (s.me?.shareFrom) localStorage.setItem(SHARING, '1');
    else localStorage.removeItem(SHARING);
  } catch {
    // storage blocked: results go when the "Ask a teacher" screen is opened
  }
});
