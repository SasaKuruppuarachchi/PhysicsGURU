import { describe, expect, it } from 'vitest';
import { optionOrder, type VivaQuestion } from '../../src/engine/viva';

// Review rule (teen tester, exp28): the right answer must not be given away by being the longest
// option. Every experiment's viva, in English: the right option is at most 1.2 × as long as the
// longest wrong one, and the longest of all in at most half of the questions.
const contents = import.meta.glob<{ VIVA?: readonly VivaQuestion[] }>(
  '../../src/experiments/*/content.ts',
  { eager: true },
);
const bundles = import.meta.glob<Record<string, string>>(
  '../../src/experiments/*/locales/en.json',
  {
    eager: true,
    import: 'default',
  },
);

describe('viva options give nothing away', () => {
  const exps = Object.keys(contents).map((p) => p.split('/').at(-2)!);
  it('finds the experiments', () => expect(exps.length).toBeGreaterThanOrEqual(3));
  for (const exp of exps) {
    it(`${exp}: the right option is not the tell-tale longest`, () => {
      const viva = contents[`../../src/experiments/${exp}/content.ts`]!.VIVA ?? [];
      const en = bundles[`../../src/experiments/${exp}/locales/en.json`]!;
      let longest = 0;
      for (const q of viva) {
        const len = Array.from({ length: q.options }, (_, i) => en[`viva.${q.id}.o${i}`]!.length);
        const right = len[q.correct]!;
        const wrong = Math.max(...len.filter((_, i) => i !== q.correct));
        expect(right, `${exp} ${q.id}`).toBeLessThanOrEqual(1.2 * wrong);
        if (right >= wrong) longest++;
      }
      expect(longest, exp).toBeLessThanOrEqual(viva.length / 2);
    });
  }
  it('shuffles the options per seed and question, the same way every time', () => {
    expect(optionOrder(3, 'walls', 4)).toEqual(optionOrder(3, 'walls', 4));
    expect([...optionOrder(3, 'walls', 4)].sort()).toEqual([0, 1, 2, 3]);
    const places = new Set(
      Array.from({ length: 40 }, (_, s) => optionOrder(s, 'walls', 4).indexOf(1)),
    );
    expect(places.size).toBe(4); // the right option is not always in one place
  });
});
