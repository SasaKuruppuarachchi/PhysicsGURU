/**
 * Sheet 21's translator. One folder serves 21(i) and 21(ii): a key with a `@ii` twin (the title,
 * the instructions that differ) is read from the twin while sheet 21(ii) is open.
 */
import { type Bundles, type Lang } from '../../i18n/translator';
import { createExpTranslator, type LabKey } from '../../i18n/lab';
import { useSettings } from '../../app/settings';
import si from './locales/si.json';
import sien from './locales/sien.json';
import en from './locales/en.json';
import ta from './locales/ta.json';
import { variant } from './content';

export type Exp21Key = (keyof typeof si & string) | LabKey;

const base = createExpTranslator({ si, sien, en, ta } as Bundles<typeof si>);
type T = ReturnType<typeof base>;

const TWINS = new Set(
  Object.keys(si)
    .filter((k) => k.endsWith('@ii'))
    .map((k) => k.slice(0, -3)),
);

/** The key to read for the open sheet. */
export function keyFor(key: string): string {
  return variant() === 'ii' && TWINS.has(key) ? `${key}@ii` : key;
}

function tr(lang: Lang): T {
  const t = base(lang);
  return ((key: string, vars?: Parameters<T>[1]) => t(keyFor(key) as never, vars)) as T;
}

/** Translator for sheet 21's own strings, over the shared lab words. */
export function useExpT() {
  return tr(useSettings((s) => s.lang));
}

export { tr as exp21Translator };
