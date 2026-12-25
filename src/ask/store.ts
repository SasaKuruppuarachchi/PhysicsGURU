/** Who is signed in, whether the lab's question sheet is open, and the calls to the server. */
import { create } from 'zustand';
import { rememberedRole, rememberRole } from './flag';
import type { Me, PublicQuestion, Role } from './shared';

interface AskState {
  /** undefined: not asked yet; null: nobody */
  me: Me | null | undefined;
  /** the question sheet over a practical is open (the lab pauses) */
  sheet: boolean;
}
export const useAsk = create<AskState>()(() => ({ me: undefined, sheet: false }));
useAsk.subscribe((s, prev) => {
  if (s.me !== prev.me && s.me !== undefined) rememberRole(s.me?.role ?? null);
});

/** The signed-in type of account; before the server has answered, as it was on this device. */
export function useRole(): Role | 'guest' {
  const me = useAsk((s) => s.me);
  return me === undefined ? (rememberedRole() ?? 'guest') : (me?.role ?? 'guest');
}

/** The server's (or the connection's) reason; shown through errorKey(). */
export class AskError extends Error {}

export async function api<T = unknown>(path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(
      `/api/ask/${path}`,
      body === undefined
        ? {}
        : {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(body),
          },
    );
  } catch {
    throw new AskError('offline');
  }
  let data: { error?: string };
  try {
    data = (await res.json()) as { error?: string };
  } catch {
    // not our server (a page instead of JSON): the board is not set up here
    throw new AskError(res.status >= 500 ? 'server' : 'off');
  }
  if (!res.ok) {
    // signed out meanwhile (another device, a new PIN)
    if (data.error === 'signin') useAsk.setState({ me: null });
    throw new AskError(data.error ?? 'server');
  }
  return data as T;
}

/** Calls that change who is signed in answer with `me`. */
export async function apiMe(path: string, body?: unknown): Promise<void> {
  const { me } = await api<{ me: Me | null }>(path, body);
  useAsk.setState({ me });
}

export const codeOf = (e: unknown): string => (e instanceof AskError ? e.message : 'server');

const KEY = (exp: string) => `pg.ask.board.${exp}`;

/** The published questions of a practical; offline, the ones seen last time. */
export async function loadBoard(
  exp: string,
): Promise<{ questions: PublicQuestion[]; saved: boolean }> {
  try {
    const { questions } = await api<{ questions: PublicQuestion[] }>(`board?exp=${exp}`);
    try {
      localStorage.setItem(KEY(exp), JSON.stringify(questions));
    } catch {
      // storage full: nothing to read offline
    }
    return { questions, saved: false };
  } catch (e) {
    const old = codeOf(e) === 'offline' ? localStorage.getItem(KEY(exp)) : null;
    if (!old) throw e;
    return { questions: JSON.parse(old) as PublicQuestion[], saved: true };
  }
}
