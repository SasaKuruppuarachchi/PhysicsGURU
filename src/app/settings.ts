import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_LANG, type Lang } from '../i18n/translator';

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

/** Stored settings from an older version → the current shape. */
export function migrateSettings(old: unknown, version: number): SettingsState {
  const s = { ...((old ?? {}) as Partial<SettingsState>) };
  // v2 (2026-12-16): the new default "සිංහල + English" mode replaces the old default Sinhala.
  // Pure Sinhala stays one tap away in Settings.
  if (version < 2 && s.lang === 'si') s.lang = 'sien';
  return s as SettingsState;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      lang: DEFAULT_LANG,
      mode: 'practice',
      liteMode: false,
      liteSuggested: false,
      sound: false,
      altitudeM: 0,
      installDismissed: false,
      set: (patch) => set(patch),
    }),
    {
      name: 'pg.settings',
      version: 2,
      migrate: migrateSettings,
    },
  ),
);
