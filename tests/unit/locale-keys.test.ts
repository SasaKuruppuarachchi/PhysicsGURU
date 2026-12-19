/**
 * Every literal text key an experiment's code asks for exists in its English bundle or in the
 * shared lab bundle (a missing key shows on screen as the bare key, e.g. "title").
 */
import { describe, expect, it } from 'vitest';
import lab from '../../src/i18n/lab/en.json';

const PATTERNS = [
  /\bet\(\s*'([^'$]+)'/g,
  /\b(?:titleKey|instrKey|hintKey|key):\s*'([^']+)'/g,
  /\baskConfirm\w*\(\s*'([^']+)'/g,
  /'(wait\.\w+)'/g,
];

/** Source text of every .ts/.tsx file under src (Vite's glob; no Node APIs in the tests). */
const SOURCES = import.meta.glob<string>('/src/**/*.{ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const EN = import.meta.glob<Record<string, string>>('/src/experiments/*/locales/en.json', {
  import: 'default',
  eager: true,
});

function sources(dir: string): string[] {
  return Object.keys(SOURCES).filter((p) => p.startsWith('/' + dir + '/'));
}
/** every experiment with an English bundle */
const IDS = Object.keys(EN).map((p) => p.split('/')[3]!);
const ownEn = (id: string) => EN[`/src/experiments/${id}/locales/en.json`]!;

function keysUsed(files: string[]): Set<string> {
  const out = new Set<string>();
  for (const f of files) {
    const src = SOURCES[f]!;
    for (const re of PATTERNS) for (const m of src.matchAll(re)) out.add(m[1]!);
  }
  return out;
}

describe.each(IDS)('%s text keys', (id) => {
  it('every literal key is in its en bundle or the lab bundle', () => {
    const own = ownEn(id);
    const missing = [...keysUsed(sources(`src/experiments/${id}`))].filter(
      (k) => !(k in own) && !(k in lab),
    );
    expect(missing).toEqual([]);
    expect(own.title).toBeTruthy();
  });
});

describe('shared lab UI', () => {
  it('every literal key in src/ui and src/engine is in the lab bundle or in every experiment', () => {
    const owns = IDS.map(ownEn);
    // the registry's keys are app words (src/i18n/en.json), checked by the i18n test
    const files = [...sources('src/ui'), ...sources('src/engine')].filter(
      (f) => !f.endsWith('registry.ts'),
    );
    const missing = [...keysUsed(files)].filter(
      (k) => !(k in lab) && !owns.every((own) => k in own),
    );
    expect(missing).toEqual([]);
  });
});
