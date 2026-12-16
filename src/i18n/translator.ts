/**
 * A tiny typed i18n.
 *
 * - Sinhala (`si`) is the master bundle: its keys define the key type, so a typo in a key is a
 *   compile error.
 * - An entry is either a plain string or `{ text, _review }`. `_review: true` marks strings that
 *   were drafted (not written by the teacher) and need a native-speaker review.
 * - `sien` ("සිංහල + English", the default) is Sinhala with everyday English for app chrome and
 *   game words (Home, Next →, Score, Correct!). Its bundle holds only those overrides; every other
 *   key comes from Sinhala. A string is either a short English label or a whole Sinhala sentence,
 *   never a mix (see docs/LANGUAGE.md).
 * - Fallback order: selected language → (sien: Sinhala →) English → the key itself.
 * - Interpolation: `{{name}}`.
 *
 * All text is shown through React/HTML, never inside WebGL (Sinhala needs the browser's shaper).
 */

export type Lang = 'sien' | 'si' | 'en' | 'ta';
export const LANGS: readonly Lang[] = ['sien', 'si', 'en', 'ta'];
export const DEFAULT_LANG: Lang = 'sien';

/** The page's `lang` attribute: the mixed mode is Sinhala text with English labels. */
export function htmlLang(lang: Lang): 'si' | 'en' | 'ta' {
  return lang === 'sien' ? 'si' : lang;
}

const SINHALA = /[\u0D80-\u0DFF]/;
const LATIN = /[A-Za-z]{2}/;

/**
 * `{ lang: 'en' }` for a Latin-only label (no Sinhala letters), else `{}`. Spread it on the element
 * that shows the label, so a Sinhala screen-reader voice switches to English for it (WCAG 3.1.2).
 */
export function enLang(text: string): { lang?: 'en' } {
  return LATIN.test(text) && !SINHALA.test(text) ? { lang: 'en' } : {};
}

export type Entry = string | { text: string; _review?: boolean; note?: string };
export type Bundle = Record<string, Entry>;

export interface Bundles<B extends Bundle> {
  si: B;
  /** overrides for the mixed mode; missing keys come from `si` */
  sien: Partial<Record<keyof B, Entry>>;
  en: Partial<Record<keyof B, Entry>>;
  ta: Partial<Record<keyof B, Entry>>;
}

export type Vars = Record<string, string | number>;
export type TFn<K extends string> = (key: K, vars?: Vars) => string;

export function entryText(e: Entry | undefined): string | undefined {
  if (e === undefined) return undefined;
  return typeof e === 'string' ? e : e.text;
}

export function interpolate(s: string, vars?: Vars): string {
  if (!vars) return s;
  return s.replace(/\{\{(\w+)\}\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m));
}

export function createTranslator<B extends Bundle>(
  bundles: Bundles<B>,
): (lang: Lang) => TFn<keyof B & string> {
  const cache = new Map<Lang, TFn<keyof B & string>>();
  return (lang) => {
    let t = cache.get(lang);
    if (!t) {
      const primary = bundles[lang] as Partial<Record<string, Entry>>;
      const second = (lang === 'sien' ? bundles.si : {}) as Partial<Record<string, Entry>>;
      const fallback = bundles.en as Partial<Record<string, Entry>>;
      t = (key, vars) => {
        const s =
          entryText(primary[key]) ?? entryText(second[key]) ?? entryText(fallback[key]) ?? key;
        return interpolate(s, vars);
      };
      cache.set(lang, t);
    }
    return t;
  };
}

/** Keys whose Sinhala entry is still marked `_review: true`. Used by the review report and tests. */
export function reviewKeys(bundle: Bundle): string[] {
  return Object.entries(bundle)
    .filter(([, e]) => typeof e === 'object' && e._review === true)
    .map(([k]) => k);
}
