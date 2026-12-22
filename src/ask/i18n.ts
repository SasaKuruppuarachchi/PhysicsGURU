import { createTranslator, enLang, type Bundles } from '../i18n/translator';
import { useSettings } from '../app/settings';
import si from './locales/si.json';
import sien from './locales/sien.json';
import en from './locales/en.json';

export type AskKey = keyof typeof si & string;

const bundle = createTranslator({ si, sien, en, ta: {} } as Bundles<typeof si>);

export function useAskT() {
  return bundle(useSettings((s) => s.lang));
}

/** The text of `error` from the server (or 'offline'); an unknown code reads as "our side". */
export function errorKey(code: string): AskKey {
  const k = `err.${code}`;
  return k in si ? (k as AskKey) : 'err.server';
}

export { enLang };
