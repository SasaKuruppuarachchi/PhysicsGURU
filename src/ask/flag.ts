/**
 * "Ask a teacher" (D77) is not open to students yet: it shows only when the app is opened with
 * `?ask=1` (or `?ask=setup`, which also offers the admin's first sign-up), and on a device where
 * somebody has signed in (D91). Without it nothing of it is drawn, loaded or asked from the network.
 * To open it for everyone, set ASK_ON to true.
 */
import type { Role } from './shared';

const HERE = 'pg.ask.here';

/** On this device: the type of account signed in last, 'guest' after signing out, or null. */
export function rememberedRole(): Role | 'guest' | null {
  try {
    return localStorage.getItem(HERE) as Role | 'guest' | null;
  } catch {
    return null; // storage blocked, or a test without a browser
  }
}

/** Signed in or out. A visitor who has never signed in leaves no trace. */
export function rememberRole(role: Role | null): void {
  if (!role && !rememberedRole()) return;
  try {
    localStorage.setItem(HERE, role ?? 'guest');
  } catch {
    // not remembered: the address with ?ask=1 still opens it
  }
}

const asked =
  typeof location !== 'undefined' ? new URLSearchParams(location.search).get('ask') : null;
export const ASK_ON = asked !== null || rememberedRole() !== null;
export const ASK_SETUP = asked === 'setup';
