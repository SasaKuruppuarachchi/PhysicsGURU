import { createTranslator, type Bundles } from '../../i18n/translator';
import { useSettings } from '../../app/settings';
import si from './locales/si.json';
import sien from './locales/sien.json';
import en from './locales/en.json';
import ta from './locales/ta.json';

export type Exp26Key = keyof typeof si & string;
const tr = createTranslator({ si, sien, en, ta } as Bundles<typeof si>);

/** Translator for Experiment 26's own strings. */
export function useExpT() {
  return tr(useSettings((s) => s.lang));
}
export { tr as exp26Translator };
