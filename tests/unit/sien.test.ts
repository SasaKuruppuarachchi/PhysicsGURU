import { describe, expect, it } from 'vitest';
import {
  createTranslator,
  DEFAULT_LANG,
  enLang,
  entryText,
  htmlLang,
  type Bundles,
  type Entry,
} from '../../src/i18n/translator';
import si from '../../src/i18n/si.json';
import sien from '../../src/i18n/sien.json';
import en from '../../src/i18n/en.json';
import ta from '../../src/i18n/ta.json';
import xsi from '../../src/experiments/exp26/locales/si.json';
import xsien from '../../src/experiments/exp26/locales/sien.json';
import xen from '../../src/experiments/exp26/locales/en.json';
import xta from '../../src/experiments/exp26/locales/ta.json';
import lsi from '../../src/i18n/lab/si.json';
import lsien from '../../src/i18n/lab/sien.json';
import asi from '../../src/ask/locales/si.json';
import asien from '../../src/ask/locales/sien.json';
import everyday from '../../src/i18n/everyday.json';
import { migrateSettings, useSettings } from '../../src/app/settings';
import { exp26Translator } from '../../src/experiments/exp26/i18n';

const SINHALA = /[඀-෿]/;
/** docs/LANGUAGE.md rule 1: words students say in English inside a Sinhala sentence */
const EVERYDAY = new RegExp(`\\b(${everyday.words.join('|')})\\b`, 'gi');
const BUNDLES = [
  { name: 'common', si, sien },
  { name: 'exp26', si: xsi, sien: xsien },
  { name: 'lab', si: lsi, sien: lsien },
  { name: 'ask', si: asi, sien: asien },
] as const;

/** Keys that carry the lesson or the practical work: they must stay Sinhala in the mixed mode. */
const TEACHING =
  /^(stage\.\w+\.(instr|hint|ghost)|mistake\.|item\.|viva\.\w+\.(q|o\d|why)$|heat\.|transfer\.|graph\.|calc\.(sampleMass|waterMass|sampleFall|waterRise|S|dS|wrong\.)|results\.(trueS|diff|lowNote|noBadge|badgeWhy|material|cat\.(procedure|readings|graph|calculation))|reading\.(prompt|checkAgain|invalid)|zoom\.|look\.|setup\.|balance\.(heavy|light|notBalanced)|pour\.|weigh\.|material\.|settings\.(altitude|storage\.|lite\.help)|install\.(why|ios\.step|ios\.why))/;

describe('සිංහල + English (sien) mode', () => {
  it('is the default, and the page language stays Sinhala', () => {
    expect(DEFAULT_LANG).toBe('sien');
    expect(useSettings.getState().lang).toBe('sien');
    expect(htmlLang('sien')).toBe('si');
  });

  it('moves stored settings from the old default Sinhala to the mixed mode', () => {
    expect((migrateSettings({ lang: 'si' }, 1) as { lang: string }).lang).toBe('sien');
    expect((migrateSettings({ lang: 'en' }, 1) as { lang: string }).lang).toBe('en');
  });

  it('uses English labels for app words and Sinhala for everything else', () => {
    const tr = createTranslator({ si, sien, en, ta } as Bundles<typeof si>)('sien');
    const xtr = createTranslator({ si: xsi, sien: xsien, en: xen, ta: xta } as Bundles<typeof xsi>)(
      'sien',
    );
    expect(tr('nav.home')).toBe('Home');
    expect(tr('panel.next')).toBe('Next →');
    expect(exp26Translator('sien')('calc.check')).toBe('Check'); // shared lab word
    expect(exp26Translator('sien')('balance.heavy')).toMatch(SINHALA); // shared, teaching
    expect(xtr('stage.setup.instr')).toBe(entryText(xsi['stage.setup.instr']));
    expect(tr('home.exp26.title')).toBe(entryText(si['home.exp26.title']));
  });

  for (const b of BUNDLES) {
    it(`${b.name}: overrides only existing keys, never a teaching key in English`, () => {
      for (const [k, e] of Object.entries(b.sien)) {
        expect(b.si, k).toHaveProperty([k]);
        const text = entryText(e)!;
        if (TEACHING.test(k)) expect(text, k).toMatch(SINHALA);
      }
    });

    it(`${b.name}: each entry is an English label, or Sinhala with everyday English words only`, () => {
      for (const [k, e] of Object.entries(b.sien)) {
        const text = entryText(e)!;
        if (!SINHALA.test(text)) continue; // an English label
        // besides the everyday words, Latin only inside quotes, naming an on-screen button ("Check")
        const outside = text
          .replace(/"[^"]*"/g, '')
          .replace(/\{\{\w+\}\}/g, '')
          .replace(EVERYDAY, '');
        expect(outside, k).not.toMatch(/[A-Za-z]{2}/);
      }
    });
  }

  it('says admin, teacher, class and account in English on the "Ask a teacher" screens', () => {
    const formal = /පරිපාලක|ගුරුවර|පන්ති|ගිණුම|මුරපද|සිසු|අන්තර්ජාල/;
    const shown = Object.entries(asi).map(([k, e]) => [
      k,
      entryText((asien as Record<string, Entry>)[k] ?? e)!,
    ]);
    expect(shown.filter(([, text]) => formal.test(text!))).toEqual([]);
  });

  it('marks Latin-only labels as English for screen readers', () => {
    expect(enLang('Next →')).toEqual({ lang: 'en' });
    expect(enLang('ඊළඟ පියවර →')).toEqual({});
    expect(enLang('+12 XP')).toEqual({ lang: 'en' });
    expect(enLang('θ = 31.5 °C')).toEqual({});
  });
});
