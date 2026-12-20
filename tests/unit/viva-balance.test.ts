import { describe, expect, it } from 'vitest';
import { optionOrder, type VivaQuestion } from '../../src/engine/viva';

// Review rule (teen tester, exp28): the right answer must not be given away by being the longest
// option. Every experiment's viva, in English: the right option is at most 1.2 × as long as the
// longest wrong one, and the longest of all in at most half of the questions.
type Vivas = {
  VIVA?: readonly VivaQuestion[];
  VIVA_I?: readonly VivaQuestion[];
  VIVA_II?: readonly VivaQuestion[];
};
// Two sheets in one folder (exp21, exp22): VIVA_I and VIVA_II, the second reading `@ii` twins.
const contents = import.meta.glob<Vivas>('../../src/experiments/*/content.ts', { eager: true });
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
    const c = contents[`../../src/experiments/${exp}/content.ts`]!;
    const sets: [string, readonly VivaQuestion[], string][] = [
      ['', c.VIVA ?? [], ''],
      [' (i)', c.VIVA_I ?? [], ''],
      [' (ii)', c.VIVA_II ?? [], '@ii'],
    ];
    for (const [name, viva, twin] of sets) {
      if (viva.length === 0) continue;
      it(`${exp}${name}: the right option is not the tell-tale longest`, () => {
        const en = bundles[`../../src/experiments/${exp}/locales/en.json`]!;
        const text = (k: string) => en[k + twin] ?? en[k]!;
        let longest = 0;
        for (const q of viva) {
          const len = Array.from(
            { length: q.options },
            (_, i) => text(`viva.${q.id}.o${i}`).length,
          );
          const right = len[q.correct]!;
          const wrong = Math.max(...len.filter((_, i) => i !== q.correct));
          expect(right, `${exp} ${q.id}`).toBeLessThanOrEqual(1.2 * wrong);
          if (right >= wrong) longest++;
        }
        expect(longest, exp).toBeLessThanOrEqual(viva.length / 2);
      });
    }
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
