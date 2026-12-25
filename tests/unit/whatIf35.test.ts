/** The "What if…?" tests of Experiment 35 (D94) do what their texts say, and its page's numbers. */
import { describe, expect, it } from 'vitest';
import {
  CHANGES,
  CHANGE_IDS,
  CLEAR,
  compare,
  NORMAL,
  readyLab,
  runSetup,
  type ChangeId,
} from '../../src/sim/whatIf35';
import { METALS, pairOf } from '../../src/experiments/exp35/curious/metals';

const usual = runSetup(NORMAL);
const out = Object.fromEntries(CHANGE_IDS.map((k) => [k, runSetup(CHANGES[k])])) as Record<
  ChangeId,
  ReturnType<typeof runSetup>
>;

describe('"What if?" for Experiment 35', () => {
  it('the usual practical finds the ratio of the emfs', () => {
    expect(usual.ratio).toBeCloseTo(1.5 / 1.08, 2);
  });

  it('each change does to the balance length what its text says, clearly', () => {
    const want: Record<ChangeId, string> = {
      pack: 'lower',
      box: 'higher',
      bigR: 'same',
      recharge: 'lower',
      drag: 'lower',
    };
    for (const k of CHANGE_IDS) {
      expect(compare(out[k].l1, usual.l1), k).toBe(want[k]);
      if (want[k] !== 'same') expect(Math.abs(out[k].l1 - usual.l1), k).toBeGreaterThan(2 * CLEAR);
    }
    expect(out.bigR.l1).toBe(usual.l1);
    expect(out.pack.l1 / usual.l1).toBeCloseTo(0.5, 2);
  });

  it('the ratio changes only with the cell and with a worn wire', () => {
    for (const k of ['pack', 'box', 'bigR'] as const)
      expect(out[k].ratio.toFixed(2), k).toBe(usual.ratio.toFixed(2));
    expect(out.recharge.ratio).toBeCloseTo(1.2 / 1.08, 2);
    expect(out.drag.ratio - usual.ratio).toBeGreaterThan(0.03);
  });

  it('with 10 Ω in series there is no balance point', () => {
    expect(readyLab({ ...NORMAL, R0: 10 }).balancePoint()).toBeNull();
  });

  it('one thing is different each time', () => {
    for (const k of CHANGE_IDS) {
      const keys = Object.keys(NORMAL) as (keyof typeof NORMAL)[];
      expect(
        keys.filter((x) => CHANGES[k][x] !== NORMAL[x]),
        k,
      ).toHaveLength(1);
    }
  });

  it('the lemon: 0.9 V alone and 0.33 V across 1000 Ω; almost nothing for a bulb of 8 Ω', () => {
    const r = (1000 * (0.9 - 0.33)) / 0.33;
    expect(Math.round(r / 100) * 100).toBe(CHANGES.bigR.r1);
    const bulb = (0.9 * 8) / (r + 8);
    expect(bulb).toBeGreaterThan(0.002);
    expect(bulb).toBeLessThan(0.01);
  });

  it('two metals: zinc and copper are the Daniell cell, the ends of the row the most', () => {
    expect(pairOf('Cu', 'Zn')).toMatchObject({ minus: { id: 'Zn' }, plus: { id: 'Cu' } });
    expect(pairOf('Cu', 'Zn').E).toBeCloseTo(1.1);
    const all = METALS.flatMap((a) => METALS.filter((b) => b !== a).map((b) => pairOf(a.id, b.id)));
    expect(Math.max(...all.map((p) => p.E))).toBe(pairOf('Mg', 'Ag').E);
  });
});
