/**
 * How the app speaks (docs/LANGUAGE.md, D69), checked over every bundle: one word per touch
 * action, no English sentences or apparatus names in the mixed mode, no broken variables.
 */
import { describe, expect, it } from 'vitest';
import { entryText, type Entry } from '../../src/i18n/translator';

type Bundle = Record<string, Entry>;
const files = import.meta.glob<{ default: Bundle }>(
  [
    '../../src/i18n/{si,sien,en}.json',
    '../../src/i18n/lab/*.json',
    '../../src/experiments/*/locales/*.json',
    '../../src/ask/locales/*.json',
  ],
  { eager: true },
);
const strings = (lang: string) =>
  Object.entries(files)
    .filter(([f]) => f.endsWith(`/${lang}.json`))
    .flatMap(([f, m]) =>
      Object.entries(m.default).map(([k, e]) => ({
        at: `${f.replace('../../src/', '')} ${k}`,
        text: entryText(e) ?? '',
      })),
    );

describe('wording', () => {
  it('finds every bundle', () => {
    expect(strings('si').length).toBeGreaterThan(3000);
  });

  it('Sinhala uses one word per touch action', () => {
    const awkward = /තට්ටු ක|ලිස්සන්න|හසුරුව|අල්ලාගෙන සිටි|මුදා හර|භාවිතා|න්නද\?/;
    expect(strings('si').filter((s) => awkward.test(s.text))).toEqual([]);
  });

  it('variables have double braces', () => {
    const all = [...strings('si'), ...strings('en'), ...strings('sien')];
    expect(all.filter((s) => /(^|[^{]){\w+}([^}]|$)/.test(s.text))).toEqual([]);
  });

  it('the mixed mode has short English labels only, and no apparatus names', () => {
    const apparatus =
      /telescope|eyepiece|collimator|prism|vernier|calliper|barometer|thermometer|stopwatch|burner|bunsen|calorimeter|galvanometer|spectrometer/i;
    const latin = strings('sien').filter((s) => !/[\u0D80-\u0DFF]/.test(s.text));
    expect(latin.filter((s) => s.text.split(/\s+/).length > 8)).toEqual([]);
    expect(latin.filter((s) => apparatus.test(s.text))).toEqual([]);
  });
});
