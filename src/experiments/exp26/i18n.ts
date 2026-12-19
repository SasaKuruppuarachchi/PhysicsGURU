import { type Bundles } from '../../i18n/translator';
import { createExpTranslator, type LabKey } from '../../i18n/lab';
import { useSettings } from '../../app/settings';
import si from './locales/si.json';
import sien from './locales/sien.json';
import en from './locales/en.json';
import ta from './locales/ta.json';

export type Exp26Key = (keyof typeof si & string) | LabKey;

const tr = createExpTranslator({ si, sien, en, ta } as Bundles<typeof si>);

/** Translator for Experiment 26's own strings, over the shared lab words. */
export function useExpT() {
  return tr(useSettings((s) => s.lang));
}

export { tr as exp26Translator };
