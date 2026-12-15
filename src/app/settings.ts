import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Lang } from '../i18n/translator';

export type Mode = 'practice' | 'exam';

export interface SettingsState {
  lang: Lang;
  mode: Mode;
  liteMode: boolean;
  /** true once the user answered the "turn on lite mode?" suggestion */
  liteSuggested: boolean;
  sound: boolean;
  altitudeM: number;
  installDismissed: boolean;
  set: (patch: Partial<Omit<SettingsState, 'set'>>) => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      lang: 'si',
      mode: 'practice',
      liteMode: false,
      liteSuggested: false,
      sound: false,
      altitudeM: 0,
      installDismissed: false,
      set: (patch) => set(patch),
    }),
    { name: 'pg.settings', version: 1 },
  ),
);
