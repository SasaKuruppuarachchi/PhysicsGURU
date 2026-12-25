import { create } from 'zustand';

/** Screens. No router library: the app has a handful of screens and must work offline from "/". */
export type Screen =
  | { name: 'home' }
  /** the list of practicals, behind the "Virtual lab" entry of the home screen */
  | { name: 'lab' }
  /** the detailed theory animations: the list, and one of them (D78) */
  | { name: 'studies' }
  | { name: 'study'; id: string }
  /** "Still curious?" of a practical (D94) */
  | { name: 'curious'; id: string }
  | { name: 'settings' }
  | { name: 'about' }
  | { name: 'history' }
  /** "Ask a teacher" (src/ask, D77) */
  | { name: 'ask' }
  | { name: 'experiment'; id: string };

interface NavState {
  screen: Screen;
  /** open a screen (one entry in the browser's history, so the phone's Back closes it) */
  go: (s: Screen) => void;
  /** back to where this screen was opened from */
  up: () => void;
}

interface Entry {
  pg: { screen: Screen; depth: number };
}

const hasHistory = typeof window !== 'undefined' && typeof history !== 'undefined';
const HOME: Entry = { pg: { screen: { name: 'home' }, depth: 0 } };

/** Asked before the phone's Back leaves the screen (an unfinished practical); null: just leave. */
let guard: (() => Promise<boolean>) | null = null;
export function setLeaveGuard(g: typeof guard): void {
  guard = g;
}

/** scroll position of each depth, so that the list opens where the student left it */
const scrolls: number[] = [];
let depth = 0;
let asking = false;

export const useNav = create<NavState>()((set, get) => ({
  screen: { name: 'home' },
  go: (screen) => {
    // a finished practical is not a place to come back to: the next screen takes its entry
    // (nor is a film that has been seen to its end)
    const from = get().screen.name;
    const replace = from === 'experiment' || (from === 'study' && screen.name === 'curious');
    if (hasHistory) {
      if (!replace) scrolls[depth++] = window.scrollY;
      const e: Entry = { pg: { screen, depth } };
      if (replace) history.replaceState(e, '');
      else history.pushState(e, '');
      window.scrollTo(0, 0);
    }
    set({ screen });
  },
  up: () => {
    guard = null;
    if (hasHistory && depth > 0) history.back();
    else set({ screen: { name: 'home' } });
  },
}));

function show(e: Entry): void {
  depth = e.pg.depth;
  useNav.setState({ screen: e.pg.screen });
  const y = scrolls[depth] ?? 0;
  // after the screen has been drawn (the list needs its height first)
  requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo(0, y)));
}

if (hasHistory) {
  history.scrollRestoration = 'manual';
  // a reload starts at home: an attempt is not kept over a reload
  history.replaceState(HOME, '');
  window.addEventListener('popstate', (ev) => {
    const to = (ev.state as Entry | null) ?? HOME;
    if (!guard || to.pg.depth >= depth) return show(to);
    // stay until the student has answered, then leave
    const here: Entry = { pg: { screen: useNav.getState().screen, depth } };
    history.pushState(here, '');
    if (asking) return;
    asking = true;
    void guard().then((yes) => {
      asking = false;
      if (yes) useNav.getState().up();
    });
  });
}
