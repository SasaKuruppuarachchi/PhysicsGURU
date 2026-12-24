import { describe, expect, it } from 'vitest';
import { rewards, weekOf, type Finished } from '../../src/progress/rewards';

// Bonus XP, free passes and the weekly streak (D87).
let n = 0;
const run = (day: string, p: Partial<Finished> = {}): Finished => ({
  id: `r${n++}`,
  experimentId: 'exp26',
  finishedAt: `${day}T10:00:00.000Z`,
  mode: 'practice',
  total: 0.8,
  xp: 300,
  stars: { readings: 2, viva: 3 },
  ...p,
});
const exam = (day: string, p: Partial<Finished> = {}) => run(day, { mode: 'exam', ...p });
const perfect = { total: 1, stars: { readings: 3, viva: 3 } };
const at = (day: string) => new Date(`${day}T12:00:00`);

describe('rewards', () => {
  it('a week runs from Monday to Sunday', () => {
    expect(weekOf(at('2026-12-21'))).toBe(weekOf(at('2026-12-27')));
    expect(weekOf(at('2026-12-28'))).toBe(weekOf(at('2026-12-27')) + 1);
  });

  it('2× once for each practical passed in an exam, with one free pass', () => {
    const l = [
      exam('2026-12-21', { total: 0.69 }),
      exam('2026-12-22'),
      exam('2026-12-23', { total: 0.9 }),
      exam('2026-12-23', { experimentId: 'exp33' }),
      run('2026-12-24', perfect),
    ];
    const r = rewards(l, at('2026-12-24'));
    expect(l.map((x) => r.byId[x.id]!.times)).toEqual([1, 2, 1, 2, 1]);
    expect(r.passes).toBe(2);
    expect(r.xp).toBe(7 * 300);
  });

  it('3× replaces 2×, once for each practical', () => {
    const first = [exam('2026-12-21', perfect), exam('2026-12-22'), exam('2026-12-23', perfect)];
    const r = rewards(first, at('2026-12-24'));
    expect(first.map((x) => r.byId[x.id]!.times)).toEqual([3, 1, 1]);
    expect(r.passes).toBe(1);
    const later = [exam('2026-12-21'), exam('2026-12-22', perfect)];
    expect(later.map((x) => rewards(later).byId[x.id]!.times)).toEqual([2, 3]);
  });

  it('at most three passes in hand; a used one is gone', () => {
    const five = ['exp21i', 'exp22i', 'exp25', 'exp26', 'exp27'].map((experimentId) =>
      exam('2026-12-21', { experimentId }),
    );
    expect(rewards(five).passes).toBe(3);
    expect(rewards([...five, run('2026-12-22', { passesUsed: 2 })]).passes).toBe(1);
  });

  it('the streak counts weeks, waits for this week, and every third brings a pass', () => {
    const l = ['2026-12-01', '2026-12-03', '2026-12-13', '2026-12-14'].map((d) => run(d));
    const r = rewards(l, at('2026-12-27'));
    expect(r.streak).toBe(3);
    expect(r.passes).toBe(1);
    expect(rewards(l, at('2026-12-28')).streak).toBe(0);
    expect(rewards([run('2026-12-01'), run('2026-12-16')], at('2026-12-17')).streak).toBe(1);
  });

  it('order in the list does not matter, unfinished runs do not count', () => {
    const l = [exam('2026-12-22'), exam('2026-12-21'), run('2026-12-23', { finishedAt: null })];
    const r = rewards(l, at('2026-12-24'));
    expect(r.byId[l[1]!.id]!.times).toBe(2);
    expect(r.xp).toBe(900);
  });
});
