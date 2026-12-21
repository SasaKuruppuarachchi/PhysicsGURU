/**
 * Reports waiting to be sent. A report is kept on the device (localStorage) until the server has
 * stored it, so a tester can report offline; the outbox is sent again when the browser comes
 * online and when the app starts. This is the only network call the app makes, and only for a
 * report the tester chose to send (D64).
 */
import type { Report } from './payload';

export const OUTBOX_KEY = 'pg.feedback.outbox';
export const ENDPOINT = '/api/feedback';
/** never keep more than this many unsent reports (oldest dropped) */
const MAX_QUEUED = 30;

/** What happened to one report. */
export type SendResult = 'sent' | 'queued';

type Fetch = (url: string, init: RequestInit) => Promise<{ status: number }>;

function read(): Report[] {
  try {
    const v = JSON.parse(localStorage.getItem(OUTBOX_KEY) ?? '[]') as unknown;
    return Array.isArray(v) ? (v as Report[]) : [];
  } catch {
    return [];
  }
}

function write(list: Report[]): void {
  try {
    if (list.length) localStorage.setItem(OUTBOX_KEY, JSON.stringify(list));
    else localStorage.removeItem(OUTBOX_KEY);
  } catch {
    // storage full or blocked: the report is lost, nothing else breaks
  }
}

export function queued(): number {
  return read().length;
}

/**
 * Post one report. Stored (2xx) or refused for good (4xx other than 404/408/429: a resend would
 * be refused again) → done; anything else (offline, no server, busy) → keep it.
 */
async function post(r: Report, f: Fetch): Promise<boolean> {
  try {
    const res = await f(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(r),
      keepalive: true,
    });
    if (res.status >= 200 && res.status < 300) return true;
    return res.status >= 400 && res.status < 500 && ![404, 408, 429].includes(res.status);
  } catch {
    return false;
  }
}

let flushing: Promise<number> | null = null;

/** Send everything waiting, oldest first; resolves to how many are still waiting. */
export function flush(f: Fetch = (u, i) => fetch(u, i)): Promise<number> {
  if (flushing) return flushing;
  const run = async () => {
    for (const r of read()) {
      if (!(await post(r, f))) break; // offline or no server: try again later
      write(read().filter((x) => x.id !== r.id));
    }
    return queued();
  };
  // cleared in a later microtask, after the assignment (an empty run finishes synchronously)
  flushing = run().finally(() => {
    flushing = null;
  });
  return flushing;
}

/** Keep the report, then try to send the outbox at once. */
export async function submit(r: Report, f?: Fetch): Promise<SendResult> {
  if (flushing) await flushing;
  write([...read().filter((x) => x.id !== r.id), r].slice(-MAX_QUEUED));
  await flush(f);
  return read().some((x) => x.id === r.id) ? 'queued' : 'sent';
}
