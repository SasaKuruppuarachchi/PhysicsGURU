import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_LANG, type Lang } from '../i18n/translator';

export type Mode = 'practice' | 'exam';

/** Text sizes offered in Settings (root font size, px; every rem size scales with it). */
export const FONT_SIZES = [13, 14, 15, 16, 18, 20] as const;
/** 15 px: the owner's smaller default (D65; it was 16 px). */
export const DEFAULT_FONT_PX = 15;

export interface SettingsState {
  lang: Lang;
  mode: Mode;
  liteMode: boolean;
  /** true once the user answered the "turn on lite mode?" suggestion */
  liteSuggested: boolean;
  sound: boolean;
  altitudeM: number;
  installDismissed: boolean;
  /** root font size, px (one of FONT_SIZES) */
  fontPx: number;
  /** practicals whose theory intro has been shown (it plays by itself only once) */
  theorySeen: string[];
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
      fontPx: DEFAULT_FONT_PX,
      theorySeen: [],
      set: (patch) => set(patch),
    }),
    {
      name: 'pg.settings',
      version: 2,
      migrate: migrateSettings,
    },
  ),
);

/** Apply the text size to the page (the root font size every rem size follows). */
function applyFont(px: number): void {
  if (typeof document === 'undefined') return;
  const v = (FONT_SIZES as readonly number[]).includes(px) ? px : DEFAULT_FONT_PX;
  document.documentElement.style.fontSize = `${v}px`;
}
applyFont(useSettings.getState().fontPx);
useSettings.subscribe((s, prev) => {
  if (s.fontPx !== prev.fontPx) applyFont(s.fontPx);
});
