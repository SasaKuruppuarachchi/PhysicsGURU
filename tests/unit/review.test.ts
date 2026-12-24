import { afterAll, describe, expect, it } from 'vitest';
import type { StageModule } from '../../src/engine/stages';
import type { Flow } from '../../src/engine/flow';
import { useSettings } from '../../src/app/settings';
import si21 from '../../src/experiments/exp21/locales/si.json';

// "Look at your answers" (D86), for every practical, after a real exam-mode run: an ideal run is
// right in every line; a wrong step says so with its reason, and the right value it shows is the
// one from the readings, whatever was typed.
type Mod<T> = Record<string, T>;
type Tr = (lang: string) => (key: string, vars?: Record<string, string | number>) => string;
interface Game {
  mode: string;
  viva: { ids: string[]; answers: number[]; correct: number };
  record: { mode: string } | null;
}
interface Store {
  getState(): Game & Record<string, unknown>;
  setState(p: Record<string, unknown>): void;
}
const at = (p: string, f: string) => `../../src/experiments/${p}/${f}`;
const flows = import.meta.glob<Mod<unknown>>('../../src/experiments/*/flow.ts', { eager: true });
const stagesOf = import.meta.glob<Mod<Record<string, StageModule>>>(
  '../../src/experiments/*/stages/index.ts',
  { eager: true },
);
const games = import.meta.glob<{ useGame: Store }>('../../src/experiments/*/game.ts', {
  eager: true,
});
const contents = import.meta.glob<{ setVariant?: (v: string) => void }>(
  '../../src/experiments/*/content.ts',
  { eager: true },
);
const i18ns = import.meta.glob<Mod<Tr>>('../../src/experiments/*/i18n.ts', { eager: true });

const mode = useSettings.getState().mode;
afterAll(() => useSettings.setState({ mode }));

const exps = Object.keys(flows).map((p) => p.split('/').at(-2)!);

describe('the review after an exam', () => {
  it('covers all 14 folders (16 practicals)', () => expect(exps).toHaveLength(14));

  for (const exp of exps) {
    const variants = contents[at(exp, 'content.ts')]?.setVariant ? ['i', 'ii'] : [''];
    for (const v of variants)
      it(`${exp}${v && ` (${v})`}: right lines, a wrong step, a wrong choice`, async () => {
        if (v) contents[at(exp, 'content.ts')]!.setVariant!(v);
        const f = flows[at(exp, 'flow.ts')]!;
        const flow = (v ? (f.flowOf as (v: string) => unknown)(v) : f) as Flow<string>;
        const st = stagesOf[at(exp, 'stages/index.ts')]!;
        const stages = v === 'ii' ? st.STAGES_II! : st.STAGES!;
        const { useGame } = games[at(exp, 'game.ts')]!;
        const tr = i18ns[at(exp, 'i18n.ts')]![`${exp}Translator`]!;
        useSettings.setState({ mode: 'exam' });
        flow.startAttempt(5);
        await flow.skipTo('results');
        expect(useGame.getState().record?.mode).toBe('exam');

        // only the stages of this practical: 21(ii) has no vernier count
        const met = Object.keys(useGame.getState().snapshots as object);
        for (const lang of ['en', 'si', 'sien']) {
          const all = Object.entries(stages).flatMap(([id, s]) =>
            s.review && met.includes(id) ? [{ id, lines: s.review(tr(lang)) }] : [],
          );
          expect(all.map((a) => a.id)).toEqual(expect.arrayContaining(['calc', 'viva']));
          for (const { id, lines } of all) {
            expect(lines.length, id).toBeGreaterThan(0);
            for (const l of lines) {
              expect(l.ok, `${id} ${l.id}: ${l.given} / ${l.right}`).toBe(true);
              expect(l.right).not.toMatch(/NaN|undefined|e-/);
            }
          }
        }

        // every calculation step wrong, one after the other
        const et = tr('en');
        for (const id of ['count', 'table', 'ratios', 'calc'] as const) {
          const review = stages[id]?.review;
          if (!review || !met.includes(id)) continue;
          const before = review(et);
          const state = useGame.getState()[id] as { entered: Record<string, number> };
          for (const l of before) {
            const wrong = { ...state.entered, [l.id]: state.entered[l.id]! * 3 + 7 };
            useGame.setState({ [id]: { ...state, entered: wrong } });
            const now = review(et).find((x) => x.id === l.id)!;
            expect(now.ok, `${id} ${l.id}`).toBe(false);
            expect(now.right, `${id} ${l.id}`).toBe(l.right);
            expect(now.why, `${id} ${l.id}`).toMatch(/\w+ .+/);
            expect(now.why).not.toMatch(/\{\{|undefined|NaN/);
          }
          useGame.setState({ [id]: state });
        }

        const viva = useGame.getState().viva;
        const a = viva.answers[0]!;
        useGame.setState({ viva: { ...viva, answers: [a === 0 ? 1 : 0] } });
        const lines = stages.viva!.review!(et);
        expect(lines[0]!.ok).toBe(false);
        expect(lines[0]!.given).not.toBe(lines[0]!.right);
        expect(lines[1]!.given).toBeNull();
        for (const l of lines) expect(l.why!.length).toBeGreaterThan(10);
      }, 120_000);
  }
});

describe('words for angles in sheet 21 (tester report, 21 December)', () => {
  it('minutes of angle are කලා, and the sheet says ප්‍රිස්ම කෝණය', () => {
    const all = JSON.stringify(si21);
    for (const w of ['මිනිත්තු', 'තත්පර', 'ප්‍රිස්මයේ කෝණ']) expect(all).not.toContain(w);
    expect(all).toContain('කලා');
    expect(all).toContain('ප්‍රිස්ම කෝණය');
  });
});
