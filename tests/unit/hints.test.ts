/**
 * The hints of practice (D87, D88) in all 16 practicals, read from the panel as it is drawn: each
 * wrong step gives three hints and then the unlock; the relation is not shown before the second;
 * the third, worked out, is the right answer; unlocking and starting again never leaves a student
 * stuck; an exam tells nothing.
 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { LabContext, type LabBinding } from '../../src/engine/lab';
import type { StageModule } from '../../src/engine/stages';
import type { Flow } from '../../src/engine/flow';
import type { Help } from '../../src/engine/stepHelp';
import type { HelpMap, HelpPart } from '../../src/engine/ladder';
import { bareLabel, relationOf } from '../../src/engine/relation';
import { useSettings } from '../../src/app/settings';
import type { Lang } from '../../src/i18n/translator';

// The panels are drawn to a string, where a zustand hook answers with the store's first state: here
// it answers with the state now.
vi.mock('zustand', async (original) => {
  const z = await original<typeof import('zustand')>();
  type Api = import('zustand').StoreApi<unknown>;
  const useStore = (api: Api, pick: (s: unknown) => unknown = (s) => s) =>
    z.useStore({ ...api, getInitialState: api.getState }, pick);
  const make = (init: import('zustand').StateCreator<unknown>) => {
    const api = z.createStore(init);
    return Object.assign((pick?: (s: unknown) => unknown) => useStore(api, pick), api);
  };
  return {
    ...z,
    useStore,
    create: (init?: import('zustand').StateCreator<unknown>) => (init ? make(init) : make),
  };
});

type Mod = Record<string, unknown>;
interface Part {
  entered: Record<string, number>;
  checks: number;
  help?: HelpMap;
}
interface Game {
  mode: string;
  stage: string;
  feedback: { key: string } | null;
  confirm: { key: string; resolve: (yes: boolean) => void } | null;
  record: { scores: { calculation: number }; xp: number; passesUsed?: number } | null;
}
interface Store {
  getState(): Game;
  setState(p: object): void;
}
const glob = {
  flow: import.meta.glob<Mod>('../../src/experiments/*/flow.ts', { eager: true }),
  stages: import.meta.glob<Mod>('../../src/experiments/*/stages/index.ts', { eager: true }),
  files: import.meta.glob<Mod>('../../src/experiments/*/stages/s*.tsx', { eager: true }),
  game: import.meta.glob<{ useGame: Store }>('../../src/experiments/*/game.ts', { eager: true }),
  content: import.meta.glob<Mod>('../../src/experiments/*/content.ts', { eager: true }),
  i18n: import.meta.glob<Mod>('../../src/experiments/*/i18n.ts', { eager: true }),
  help: import.meta.glob<{ help: Help }>('../../src/experiments/*/help.ts', { eager: true }),
};
const at = (exp: string, f: string) => `../../src/experiments/${exp}/${f}`;
const CHECK: Record<HelpPart, string> = {
  count: 'checkCount',
  table: 'checkTableNow',
  ratios: 'checkRatiosNow',
  calc: 'checkNow',
};

const was = useSettings.getState();
afterAll(() => useSettings.setState({ mode: was.mode, lang: was.lang }));

const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');

/** "(12.5 − 3) ÷ 2 = ?" worked out */
function workOut(x: string): number {
  const js = x
    .replace(/ = \?$/, '')
    .replace(/\|([^|]+)\|/g, 'Math.abs($1)')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-');
  expect(js, x).toMatch(/^[\d\s.()*/+\-,]*(Math\.abs[\d\s.()*/+\-,]*)*$/);
  return Function(`return (${js})`)() as number;
}

const PRACTICALS = Object.keys(glob.flow).flatMap((p) => {
  const exp = p.split('/').at(-2)!;
  return glob.content[at(exp, 'content.ts')]!.setVariant
    ? [
        { exp, v: 'i' },
        { exp, v: 'ii' },
      ]
    : [{ exp, v: '' }];
});

function open({ exp, v }: { exp: string; v: string }) {
  if (v) (glob.content[at(exp, 'content.ts')]!.setVariant as (v: string) => void)(v);
  const f = glob.flow[at(exp, 'flow.ts')]!;
  const flow = (v ? (f.flowOf as (v: string) => unknown)(v) : f) as Flow<string>;
  const st = glob.stages[at(exp, 'stages/index.ts')]!;
  const stages = (v === 'ii' ? st.STAGES_II : st.STAGES) as Record<string, StageModule>;
  const { useGame } = glob.game[at(exp, 'game.ts')]!;
  const { help } = glob.help[at(exp, 'help.ts')]!;
  const parts = help.parts.filter((p) => stages[p] && !(v === 'ii' && p === 'count'));
  const check = (part: HelpPart) => {
    const file = Object.entries(glob.files).find(
      ([p, m]) => p.includes(`/${exp}/`) && CHECK[part] in m,
    )!;
    (file[1][CHECK[part]] as () => void)();
  };
  const draw = (part: HelpPart, what: 'Panel' | 'Overlay', lang: Lang = 'en') => {
    useSettings.setState({ lang });
    const C = stages[part]![what];
    if (!C) return '';
    const lab = {
      id: exp + v,
      ids: Object.keys(stages),
      stages,
      session: useGame,
      useExpT: glob.i18n[at(exp, 'i18n.ts')]!.useExpT,
    } as unknown as LabBinding;
    return renderToStaticMarkup(
      createElement(LabContext.Provider, { value: lab }, createElement(C)),
    );
  };
  const part = (p: HelpPart) => (useGame.getState() as unknown as Record<HelpPart, Part>)[p];
  const type = (p: HelpPart, step: string, value: number) =>
    useGame.setState({
      [p]: { ...part(p), entered: { ...part(p).entered, [step]: value } },
      feedback: null,
    });
  const answer = async (p: Promise<void>, yes: boolean) => {
    await Promise.resolve();
    useGame.getState().confirm?.resolve(yes);
    useGame.setState({ confirm: null });
    await p;
  };
  return { flow, stages, useGame, help, parts, check, draw, part, type, answer };
}

/** the hint under one step, from the drawn panel */
const under = (html: string, step: string) =>
  text(
    html
      .split(`data-testid="help-${step}"`)[1]
      ?.split('</li>')[0]
      ?.replace(/^[^>]*>/, '') ?? '',
  );

describe('hints in practice', () => {
  it('covers all 16 practicals', () => expect(PRACTICALS).toHaveLength(16));

  for (const p of PRACTICALS) {
    const name = p.exp + (p.v && ` (${p.v})`);

    it(`${name}: three hints for every step, then unlocking; no mark or relation too early`, async () => {
      const lab = open(p);
      const { flow, help, useGame } = lab;
      useSettings.setState({ mode: 'practice' });
      flow.startAttempt(5);
      for (const part of lab.parts) {
        await flow.skipTo(part);
        expect(useGame.getState().stage).toBe(part);
        const spec = help.spec(part);
        const steps = spec.steps();
        const fill = () => {
          for (const s of steps) lab.type(part, s, spec.round(s, spec.want(s)!));
        };
        fill();
        const right = { ...lab.part(part).entered };
        // typed but not checked: nothing says that it is right
        expect(help.filled(part)).toBe(false);
        expect(lab.draw(part, 'Panel')).not.toMatch(/calc-mark/);
        lab.check(part);
        expect(help.filled(part), `${part} ${JSON.stringify(lab.part(part).help)}`).toBe(true);
        expect(useGame.getState().feedback?.key).not.toBe('help.look');
        for (const s of steps) {
          flow.restartStage();
          useGame.setState({ [part]: { ...lab.part(part), help: undefined, entered: right } });
          for (let k = 1; k <= 4; k++) {
            lab.type(part, s, right[s]! * 3 + 7 * k);
            lab.check(part);
            const h = lab.part(part).help![s]!;
            expect(h, `${part} ${s} try ${k}`).toMatchObject({ tries: k, ok: false, note: null });
            expect(useGame.getState().feedback?.key).toBe('help.look');
            for (const lang of ['en', 'si', 'sien'] as const) {
              const tip = under(lab.draw(part, 'Panel', lang), s);
              expect(tip, `${part} ${s} ${lang}`).toContain(k > 3 ? '3' : String(k));
              expect(tip, `${part} ${s} ${lang}`).not.toMatch(
                /\{\{|undefined|NaN|\b(hint|calc|table|help)\.\w|නිවැරදි නැත|(is|are) wrong|step \d+:/i,
              );
              if (lang !== 'en' && k < 3) expect(tip).toMatch(/[඀-෿]{3}/);
            }
            // the first hint is a thought, not the relation
            const tip = under(lab.draw(part, 'Panel'), s);
            if (k === 1 && s !== 'lc') expect(tip, `${part} ${s}`).not.toMatch(/ = .*[−÷/×]/);
            expect(lab.draw(part, 'Panel').includes(`unlock-${s}"`)).toBe(k > 3);
            if (k === 3) {
              const x = tip.match(/Your numbers: (.*?)(?: 🔓| 💬| 🎓| 🎟️|$)/u)?.[1]?.trim() ?? '';
              expect(x, `${part} ${s}: ${tip}`).toContain('?');
              expect(x.replace(/= \?|→ \?/, '')).not.toContain('?');
              if (!/[°′…→]|sin/.test(x)) {
                const v = spec.round(s, workOut(x));
                lab.type(part, s, v);
                lab.check(part);
                expect(lab.part(part).help![s]!.ok, `${part} ${s}: ${x} → ${v}, ${right[s]}`).toBe(
                  true,
                );
                expect(help.open(part, s)).toBe(true);
                lab.type(part, s, right[s]! * 3 + 7 * k); // the wrong answer from before
                useGame.setState({
                  [part]: {
                    ...lab.part(part),
                    help: { ...lab.part(part).help, [s]: h },
                  },
                });
              }
            }
          }
          await lab.answer(help.unlock(part, s, 'marks'), true);
          expect(lab.part(part).entered[s]).toBe(right[s]);
          expect(lab.part(part).help![s]).toMatchObject({ ok: true, unlocked: 'marks' });
          lab.check(part);
          expect(help.filled(part), `${part} ${s} unlocked`).toBe(true);
        }
        flow.restartStage();
        useGame.setState({ [part]: { ...lab.part(part), help: undefined } });
        fill();
        lab.check(part);
      }
      await flow.skipTo('results');
      expect(useGame.getState().record!.scores.calculation).toBe(1);
      expect(useGame.getState().record!.passesUsed).toBeUndefined();
    }, 240_000);

    it(`${name}: the notebook and the names of the steps give no relation away`, async () => {
      const lab = open(p);
      useSettings.setState({ mode: 'practice' });
      lab.flow.startAttempt(5);
      await lab.flow.skipTo('calc');
      const steps = lab.help.spec('calc').steps();
      const names = () =>
        [...lab.draw('calc', 'Panel').matchAll(/calc-label">([^<]*)</g)].map((m) => m[1]!);
      expect(names()).toHaveLength(steps.length);
      for (const n of names()) expect(n).not.toMatch(/ = .*[−÷/]|\([^()]*[−÷][^()]*\)|100/);
      const locked = text(lab.draw('calc', 'Overlay'));
      expect(locked).toContain('🔒');
      expect(locked).not.toContain('📝');
      // right: the relations are there to read
      lab.stages.calc!.autoFill!();
      const all = text(lab.draw('calc', 'Overlay'));
      expect(all).not.toContain('🔒');
      expect(all.length).toBeGreaterThan(locked.length);
      // an exam has the sheet's formulas from the start
      useSettings.setState({ mode: 'exam' });
      lab.flow.startAttempt(5);
      await lab.flow.skipTo('calc');
      const exam = text(lab.draw('calc', 'Overlay'));
      expect(exam).not.toContain('🔒');
      // and says once that the real one may not give them (D89)
      expect(exam.split('📝')).toHaveLength(2);
    }, 120_000);

    it(`${name}: unlocked and started again: it can be finished, and gives no marks`, async () => {
      const lab = open(p);
      const { flow, help, useGame } = lab;
      useSettings.setState({ mode: 'practice' });
      flow.startAttempt(5);
      await flow.skipTo('calc');
      const spec = help.spec('calc');
      const steps = spec.steps();
      const last = steps.at(-1)!;
      const wrong = (k: number) => {
        for (const s of steps.slice(0, -1)) lab.type('calc', s, spec.round(s, spec.want(s)!));
        lab.type('calc', last, spec.want(last)! * 3 + 7 * k);
        lab.check('calc');
      };
      for (let k = 1; k <= 4; k++) wrong(k);
      await lab.answer(help.unlock('calc', last, 'pass'), true);
      flow.restartStage();
      expect(lab.part('calc').entered).toEqual({});
      const html = lab.draw('calc', 'Panel');
      for (const s of steps)
        expect(html.match(new RegExp(`<button[^>]*calc-${s}"[^>]*>`))![0], s).not.toMatch(
          /disabled/,
        );
      wrong(9);
      expect(lab.draw('calc', 'Panel')).toContain(`unlock-${last}"`);
      expect(lab.draw('calc', 'Panel')).not.toContain(`pass-${last}"`);
      await help.unlock('calc', last, 'marks'); // paid for already: no question, still the pass
      expect(lab.part('calc').help![last]).toMatchObject({ ok: true, unlocked: 'pass' });
      await flow.nextStage();
      expect(useGame.getState().stage).not.toBe('calc');
      await flow.skipTo('results');
      const rec = useGame.getState().record!;
      expect(rec.passesUsed).toBe(1);
      expect(rec.scores.calculation).toBeLessThan(1);
      expect(rec.scores.calculation).toBeGreaterThan(0.6);
    }, 120_000);

    it(`${name}: an exam says neither right nor wrong`, async () => {
      const lab = open(p);
      const { flow, help, useGame } = lab;
      for (const good of [true, false]) {
        useSettings.setState({ mode: 'exam' });
        flow.startAttempt(5);
        for (const part of lab.parts) {
          await flow.skipTo(part);
          const spec = help.spec(part);
          for (const s of spec.steps())
            lab.type(part, s, good ? spec.round(s, spec.want(s)!) : 12345);
          const before = text(lab.draw(part, 'Overlay'));
          if (part === 'table') expect(before).toContain('…');
          lab.check(part);
          expect(useGame.getState().feedback).toMatchObject({ key: 'help.examSaved', tone: 'ok' });
          const html = lab.draw(part, 'Panel');
          expect(html).not.toMatch(/calc-mark|step-help|✗|✓/);
          expect(lab.part(part).help).toBeUndefined();
          await flow.nextStage();
          expect(useGame.getState().stage).not.toBe(part);
        }
      }
    }, 120_000);
  }
});

describe('a slip in an earlier step', () => {
  it('sheet 26: S worked from a wrong mass is no wrong try of S', async () => {
    const lab = open({ exp: 'exp26', v: '' });
    useSettings.setState({ mode: 'practice' });
    lab.flow.startAttempt(5);
    await lab.flow.skipTo('calc');
    const spec = lab.help.spec('calc');
    for (const s of spec.steps()) lab.type('calc', s, spec.round(s, spec.want(s)!));
    const right = { ...lab.part('calc').entered };
    lab.type('calc', 'waterMass', right.waterMass! + 11);
    lab.type('calc', 'S', right.S! * 1.1);
    lab.type('calc', 'dS', right.dS! * 1.1);
    lab.check('calc');
    expect(lab.part('calc').help).toMatchObject({
      waterMass: { tries: 1 },
      S: { tries: 0, note: 'earlier' },
      dS: { tries: 0, note: 'earlier' },
    });
    expect(lab.help.marks('calc')).toMatchObject({ waterMass: false, S: undefined });
    lab.type('calc', 'waterMass', right.waterMass!);
    lab.check('calc');
    expect(lab.part('calc').help!.S).toMatchObject({ tries: 0, note: 'stale' });
  }, 60_000);

  it('a right value rounded too far is no wrong try', async () => {
    const lab = open({ exp: 'exp33', v: '' });
    useSettings.setState({ mode: 'practice' });
    lab.flow.startAttempt(5);
    await lab.flow.skipTo('table');
    const spec = lab.help.spec('table');
    lab.type('table', 'invRp', spec.round('invRp', spec.want('invRp')!));
    lab.type('table', 'invL', 0.02);
    lab.check('table');
    expect(lab.part('table').help!.invL).toMatchObject({ tries: 0, note: 'rounded', ok: false });
  }, 60_000);
});

describe('taking the relation out', () => {
  it('of a name', () => {
    for (const [full, bare] of [
      ['R = 100 G', 'R'],
      ['θ′ = θ₁ − θ₃ (V₁)', 'θ′ (V₁)'],
      ['f = 100/C (with its sign)', 'f (with its sign)'],
      ['Mass of water, trial 1 (m₂ − m₁)', 'Mass of water, trial 1'],
      ['Rate of flow, trial 1: (m₂ − m₁)/t', 'Rate of flow, trial 1'],
      ['ΔγV = γV(ΔG/G + Δh/(h + C) + ΔC/(h + C))', 'ΔγV'],
      ['(b) E₁/E₂ = l₁′/(l₁′ − l₂′)', '(b) E₁/E₂'],
      ['Rθ = R·l/(100 − l) for that column', 'Rθ'],
      ['1/l for that reading, in 10⁻³ cm⁻¹ (1000 ÷ l)', '1/l for that reading, in 10⁻³ cm⁻¹'],
      ['Intercept C (hθ at θ = 0, that is h₀)', 'Intercept C (hθ at θ = 0, that is h₀)'],
      ['1/v (with its sign)', '1/v (with its sign)'],
      ['(a) Δ(E₁/E₂)', '(a) Δ(E₁/E₂)'],
      ['ජලයේ ස්කන්ධය (m₂ − m₁)', 'ජලයේ ස්කන්ධය'],
    ])
      expect(bareLabel(full!)).toBe(bare);
  });

  it('keeps symbols as they are in the second hint', () => {
    expect(relationOf('Step 3: r = 1/G − R₁, with R₁ = 10 Ω.')).toBe(
      'r = 1/G − R₁, with R₁ = 10 Ω.',
    );
    expect(relationOf('Step 2 is wrong: mass of water = m₂ − m₁.')).toBe(
      'Mass of water = m₂ − m₁.',
    );
    expect(relationOf('පියවර 2 වැරදියි: D = 4')).toBe('D = 4');
  });
});
