/**
 * A tiny typed i18n.
 *
 * - Sinhala (`si`) is the master bundle: its keys define the key type, so a typo in a key is a
 *   compile error.
 * - An entry is either a plain string or `{ text, _review }`. `_review: true` marks strings that
 *   were drafted (not written by the teacher) and need a native-speaker review.
 * - Fallback order: selected language → English → the key itself.
 * - Interpolation: `{{name}}`.
 *
 * All text is shown through React/HTML, never inside WebGL (Sinhala needs the browser's shaper).
 */

export type Lang = 'si' | 'en' | 'ta';
export const LANGS: readonly Lang[] = ['si', 'en', 'ta'];

export type Entry = string | { text: string; _review?: boolean; note?: string };
export type Bundle = Record<string, Entry>;

export interface Bundles<B extends Bundle> {
  si: B;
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
      const fallback = bundles.en as Partial<Record<string, Entry>>;
      t = (key, vars) => {
        const s = entryText(primary[key]) ?? entryText(fallback[key]) ?? key;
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
