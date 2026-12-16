import { create } from 'zustand';

/** Screens. No router library: the app has a handful of screens and must work offline from "/". */
export type Screen =
  | { name: 'home' }
  | { name: 'settings' }
  | { name: 'about' }
  | { name: 'history' }
  | { name: 'experiment'; id: 'exp26' };

interface NavState {
  screen: Screen;
  go: (s: Screen) => void;
}

export const useNav = create<NavState>()((set) => ({
  screen: { name: 'home' },
  go: (screen) => {
    set({ screen });
    window.scrollTo(0, 0);
  },
}));
