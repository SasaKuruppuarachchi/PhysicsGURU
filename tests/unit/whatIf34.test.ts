/** The "What if…?" tests of Experiment 34 (D94) do what their texts say. */
import { describe, expect, it } from 'vitest';
import {
  CHANGES,
  CHANGE_IDS,
  CLEAR,
  compare,
  LAST,
  NORMAL,
  readyLab,
  ROOM,
  runSetup,
  type ChangeId,
} from '../../src/sim/whatIf34';
import { METALS, zeroAt } from '../../src/experiments/exp34/curious/zero';

const usual = runSetup(NORMAL);
const out = Object.fromEntries(CHANGE_IDS.map((k) => [k, runSetup(CHANGES[k])])) as Record<
  ChangeId,
  ReturnType<typeof runSetup>
>;

describe('"What if?" for Experiment 34', () => {
  it('the usual practical finds the α of the coil within 1 %', () => {
    expect(Math.abs(usual.alpha / 1000 / NORMAL.alpha - 1)).toBeLessThan(0.01);
  });

  it('each change does to l at 70 °C what its text says', () => {
    expect(LAST).toBe(70); // named in the question
    const want: Record<ChangeId, string> = {
      long: 'higher',
      constantan: 'lower',
      box: 'lower',
      leads: 'higher',
      falling: 'same',
      still: 'lower',
    };
    for (const k of CHANGE_IDS) {
      expect(compare(out[k].l, usual.l), k).toBe(want[k]);
      const d = Math.abs(out[k].l - usual.l);
      if (want[k] === 'same') expect(d, k).toBeLessThanOrEqual(CLEAR / 2);
      else expect(d, k).toBeGreaterThan(2 * CLEAR);
    }
  });

  it('α changes with the metal and with bad technique, not with the length or the box', () => {
    for (const k of ['long', 'box', 'falling'] as const)
      expect(Math.abs(out[k].alpha / usual.alpha - 1), k).toBeLessThan(0.02);
    expect(Math.abs(out.leads.alpha / usual.alpha - 0.9)).toBeLessThan(0.01);
    expect(out.still.alpha).toBeLessThan(0.9 * usual.alpha);
  });

  it('constantan: 100 times smaller α, and the balance stays where it was in cold water', () => {
    expect(NORMAL.alpha / CHANGES.constantan.alpha).toBeGreaterThan(100);
    const l = out.constantan.points.map((p) => p.l);
    expect(new Set(l).size).toBe(1);
    expect(l[0]).toBe(usual.points[0]!.l);
  });

  it('every test starts at room temperature, changes one thing, and keeps l between 30 and 70', () => {
    for (const k of CHANGE_IDS) {
      const s = CHANGES[k] as typeof NORMAL;
      const diff = Object.keys(NORMAL).filter((x) => s[x as 'box'] !== NORMAL[x as 'box']);
      expect(diff, k).toHaveLength(1);
      const lab = readyLab(s);
      expect(lab.bath.thermo).toBe(ROOM);
      expect(lab.hidden.R, k).toBeCloseTo(s.roomR + s.leads, 6);
      expect(lab.boxR(), k).toBe(s.box);
      for (const p of out[k].points) {
        expect(p.l, k).toBeGreaterThan(30);
        expect(p.l, k).toBeLessThan(70);
      }
    }
  });

  it('the straight lines of four metals reach zero not far from −273 °C', () => {
    for (const { id, alpha } of METALS) {
      expect(zeroAt(alpha), id).toBeGreaterThan(-275);
      expect(zeroAt(alpha), id).toBeLessThan(-235);
    }
  });
});
