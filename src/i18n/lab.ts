/**
 * Words shared by every experiment's lab screen (weighing, readings, calculation, viva, results):
 * one Sinhala text for all of them. An experiment's translator is its own bundle over these
 * (`createExpTranslator`), so an experiment may still override a shared key.
 */
import { createTranslator, type Bundle, type Bundles } from './translator';
import si from './lab/si.json';
import sien from './lab/sien.json';
import en from './lab/en.json';
import ta from './lab/ta.json';

export type LabKey = keyof typeof si & string;

export const LAB_BUNDLES = { si, sien, en, ta } as Bundles<typeof si>;

export function createExpTranslator<B extends Bundle>(own: Bundles<B>) {
  type K = keyof typeof si | keyof B;
  const merged = {
    si: { ...LAB_BUNDLES.si, ...own.si },
    sien: { ...LAB_BUNDLES.sien, ...own.sien },
    en: { ...LAB_BUNDLES.en, ...own.en },
    ta: { ...LAB_BUNDLES.ta, ...own.ta },
  } as unknown as Bundles<Record<K, string>>;
  return createTranslator(merged);
}
