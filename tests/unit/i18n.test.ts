import { describe, expect, it } from 'vitest';
import { createTranslator, entryText, reviewKeys, type Bundles } from '../../src/i18n/translator';
import si from '../../src/i18n/si.json';
import en from '../../src/i18n/en.json';
import ta from '../../src/i18n/ta.json';
import asi from '../../src/ask/locales/si.json';
import aen from '../../src/ask/locales/en.json';
import glossary from '../../src/i18n/glossary.json';

describe('i18n', () => {
  it('English has every Sinhala key and no extra keys', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(si).sort());
    expect(Object.keys(aen).sort()).toEqual(Object.keys(asi).sort());
  });

  it('every Sinhala entry is non-empty', () => {
    for (const [k, e] of Object.entries(si)) expect(entryText(e), k).toBeTruthy();
  });

  it('falls back to English, then to the key, and interpolates', () => {
    const tr = createTranslator({ si, en, ta } as Bundles<typeof si>);
    expect(tr('ta')('nav.home')).toBe('Home');
    expect(tr('si')('settings.boilingPoint', { t: '98.5' })).toContain('98.5');
    expect(tr('si')('nav.home')).toBe('මුල් පිටුව');
  });

  it('lists drafted strings for teacher review', () => {
    expect(reviewKeys(si).length).toBeGreaterThan(10);
  });

  it('uses glossary terms in the experiment title', () => {
    expect(entryText(si['home.exp26.title'])).toContain(glossary['specific heat capacity']);
    expect(entryText(si['home.exp26.title'])).toContain('මිශ්‍රණ ක්‍රම');
  });
});
