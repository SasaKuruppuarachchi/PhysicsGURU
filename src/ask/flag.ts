/**
 * "Ask a teacher" (D77) is not open to everybody yet: its door on the home screen and its buttons in
 * the practicals show only when the app is opened with `?ask=1` (or `?ask=setup`, which also offers
 * the admin's first sign-up), and on a device where somebody has signed in (D91). Signing in is in the
 * settings for everybody (D92); nothing is asked from the network before somebody goes there.
 * To open the door for everybody, let askOn() return true.
 */
import type { Role } from './shared';

const HERE = 'pg.ask.here';

/** On this device: the type of account signed in last, 'guest' after signing out, or null. */
export const rememberedRole = () => here;
let here: Role | 'guest' | null = null;
try {
  here = localStorage.getItem(HERE) as typeof here;
} catch {
  // storage blocked, or a test without a browser
}

/** Signed in or out. A visitor who has never signed in leaves no trace. */
export function rememberRole(role: Role | null): void {
  if (!role && !here) return;
  here = role ?? 'guest';
  try {
    localStorage.setItem(HERE, here);
  } catch {
    // not remembered: the settings and the address with ?ask=1 still open it
  }
}

const asked =
  typeof location !== 'undefined' ? new URLSearchParams(location.search).get('ask') : null;
/** Read when a screen opens: signing in turns it on without a reload. */
export const askOn = () => asked !== null || here !== null;
export const ASK_SETUP = asked === 'setup';
