import { createTranslator, type Bundles } from './translator';
import si from './si.json';
import en from './en.json';
import ta from './ta.json';
import { useSettings } from '../app/settings';

export type CommonKey = keyof typeof si & string;

const common = createTranslator({ si, en, ta } as Bundles<typeof si>);

/** Translator for app-wide strings, bound to the current language. */
export function useT() {
  const lang = useSettings((s) => s.lang);
  return common(lang);
}

export { common as commonTranslator };
