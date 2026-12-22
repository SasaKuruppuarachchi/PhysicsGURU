/**
 * Every detailed theory animation (D78) keeps the same rules: one for each practical, small steps,
 * time to read, every string in both languages, a question with one right answer, and numbers that
 * come from the film's own physics. A new entry in src/engine/studies.ts is checked as it is.
 */
import { describe, expect, it } from 'vitest';
import { EXPERIMENTS } from '../../src/engine/registry';
import { STUDIES } from '../../src/engine/studies';
import {
  MIN_STEP,
  planStudy,
  stepAt,
  storyTime,
  studyLabels,
  wordCount,
} from '../../src/engine/study';
import { eqText } from '../../src/ui/Eq';
import { entryText, type Entry } from '../../src/i18n/translator';

const locales = import.meta.glob<{ default: Record<string, Entry> }>(
  '../../src/experiments/*/locales/{si,en}.json',
  { eager: true },
);

it('there is one for every practical', () => {
  expect(Object.keys(STUDIES).sort()).toEqual(EXPERIMENTS.map((e) => e.id).sort());
});

describe.each(Object.keys(STUDIES))('detailed theory of %s', (id) => {
  const dir = id.replace(/i+$/, '');
  const tr = (lang: 'si' | 'en') => (key: string, vars?: Record<string, string | number>) => {
    const e = locales[`../../src/experiments/${dir}/locales/${lang}.json`]!.default[key];
    if (e === undefined) throw new Error(`${id} ${lang}: no string ${key}`);
    return entryText(e)!.replace(/\{\{(\w+)\}\}/g, (m, v: string) => String(vars?.[v] ?? m));
  };
  const load = async () => (await STUDIES[id]!.load()).default;

  it('has the parts and the length its card promises', async () => {
    const s = await load();
    expect(s.id).toBe(id);
    const plan = planStudy(s, tr('si'));
    expect(s.parts.length).toBe(STUDIES[id]!.parts);
    expect(s.parts.length).toBeGreaterThanOrEqual(4);
    expect(s.parts.length).toBeLessThanOrEqual(7);
    const min = plan[plan.length - 1]!.end / 60;
    expect(min).toBeGreaterThan(2);
    expect(min).toBeLessThan(5.5);
    expect(STUDIES[id]!.minutes).toBe(Math.round(min));
  });

  it('goes in small steps: at most 26 Sinhala words, with time to read them', async () => {
    const s = await load();
    for (const p of s.parts) {
      expect(p.steps.length).toBeGreaterThanOrEqual(2);
      expect(p.steps.length).toBeLessThanOrEqual(5);
    }
    for (const p of planStudy(s, tr('si'))) {
      const at = `${p.part + 1}.${p.step + 1}`;
      const n = wordCount(p.say);
      expect(n, at).toBeLessThanOrEqual(26);
      expect(p.end - p.at, at).toBeGreaterThanOrEqual(Math.max(MIN_STEP, n / 2));
    }
  });

  it('has all its strings in both languages, and every number filled in', async () => {
    const s = await load();
    for (const lang of ['si', 'en'] as const) {
      const et = tr(lang);
      const all = planStudy(s, et).map((p) => p.say);
      s.parts.forEach((p, i) => {
        const k = `${s.prefix}.${i + 1}`;
        all.push(et(`${k}.title`, s.vars));
        if (!p.check) return;
        for (const x of ['q', 'why', ...Array.from({ length: p.check.of }, (_, j) => `a${j + 1}`)])
          all.push(et(`${k}.${x}`, s.vars));
      });
      for (const x of all) {
        expect(x.trim()).not.toBe('');
        expect(x).not.toMatch(/\{\{|NaN|undefined|Infinity/);
      }
    }
  });

  it('asks at least two questions, each with one right answer', async () => {
    const checks = (await load()).parts.flatMap((p) => (p.check ? [p.check] : []));
    expect(checks.length).toBeGreaterThanOrEqual(2);
    for (const c of checks) {
      expect(c.right).toBeGreaterThanOrEqual(1);
      expect(c.right).toBeLessThanOrEqual(c.of);
    }
  });

  it('shows the scene inside the intro, before the camera leaves for the bench', async () => {
    const s = await load();
    const plan = planStudy(s, tr('si'));
    const leaves = s.film.beats[s.film.beats.length - 1]!.at;
    for (const p of plan) {
      expect(p.scene[0]).toBeGreaterThanOrEqual(0);
      expect(p.scene[1]).toBeGreaterThanOrEqual(p.scene[0]);
      expect(p.scene[1]).toBeLessThanOrEqual(leaves);
    }
    // the clock runs forwards inside a step and holds at its end
    for (const [i, p] of plan.entries()) {
      expect(stepAt(plan, p.at)).toBe(i);
      expect(storyTime(plan, p.at)).toBeCloseTo(p.scene[0], 9);
      expect(storyTime(plan, p.end - 0.01)).toBeCloseTo(p.scene[1], 9);
    }
  });

  it('finds every label, and its relations are complete', async () => {
    const s = await load();
    const plan = planStudy(s, tr('si'));
    const labels = studyLabels(s, plan, tr('si'));
    expect(new Set(labels.map((l) => l.id)).size).toBe(labels.length);
    for (const p of plan) {
      if (!p.eq) continue;
      const x = eqText(p.eq);
      expect(x, p.eq).not.toMatch(/[{}|"⟦⟧_]|NaN|undefined/);
      expect(x.split('(').length, p.eq).toBe(x.split(')').length);
    }
  });
});
