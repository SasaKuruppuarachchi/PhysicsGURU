/** Every "Still curious?" page (D94) has its words, its film and its links. */
import { describe, expect, it } from 'vitest';
import { CURIOUS, curiousKey, type CuriousLink } from '../../src/engine/curious';
import { STUDIES } from '../../src/engine/studies';
import { entryText, type Entry } from '../../src/i18n/translator';

const BUNDLES = import.meta.glob<Record<string, Entry>>('/src/experiments/*/locales/{si,en}.json', {
  import: 'default',
  eager: true,
});

describe.each(Object.keys(CURIOUS))('the page of %s', (id) => {
  it('has every text, a detailed film that leads to it, and links that get deeper', async () => {
    const page = (await CURIOUS[id]!()).default;
    expect(STUDIES[id]).toBeTruthy();
    expect(page.id).toBe(id);
    expect(curiousKey(id)).toBe(`${page.prefix}.puzzle`);
    expect(page.whatIf.ids.length).toBeGreaterThanOrEqual(4);
    const links: CuriousLink[] = [...page.watch, ...page.read, ...page.deep, ...page.unknown];
    const keys = [
      'puzzle',
      'answer.1',
      'answer.2',
      'answer.3',
      ...page.around.flatMap((a) => [`around.${a.id}.q`, `around.${a.id}.a`]),
      ...['intro', 'usual', 'ask'].map((x) => `if.${x}`),
      ...page.whatIf.ids.flatMap((x) => [`if.${x}`, `if.${x}.why`]),
      ...['title', 'need', 'care', 'see'].map((x) => `home.${x}`),
      ...Array.from({ length: page.home.steps }, (_, i) => `home.${i + 1}`),
      ...['q', '1', '2', '3'].map((x) => `unknown.${x}`),
      ...links.map((l) => `link.${l.id}`),
    ];
    for (const lang of ['si', 'en']) {
      const b = BUNDLES[`/src/experiments/${/^exp\d+/.exec(id)![0]}/locales/${lang}.json`]!;
      const missing = keys.filter((k) => !entryText(b[`${page.prefix}.${k}`]!));
      expect(missing, lang).toEqual([]);
    }
    for (const l of links) expect(l.url, l.id).toMatch(/^https:\/\//);
    expect(new Set(links.map((l) => l.id)).size).toBe(links.length);
    const deep = [...page.watch, ...page.read, ...page.deep].map((l) => l.depth);
    expect(deep).toEqual([...deep].sort((a, b) => a - b));
  });
});
