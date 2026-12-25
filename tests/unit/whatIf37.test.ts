/** The "What if…?" tests of Experiment 37 (D94) do what their texts say, and its page's numbers. */
import { describe, expect, it } from 'vitest';
import {
  ASKED,
  BOX,
  CHANGES,
  CHANGE_IDS,
  CLEAR,
  compare,
  NORMAL,
  readyLab,
  runSetup,
  type ChangeId,
} from '../../src/sim/whatIf37';
import { POT_PARAMS } from '../../src/sim/potParams';
import { CELL, LOADS, power } from '../../src/experiments/exp37/curious/load';

const usual = runSetup(NORMAL);
const out = Object.fromEntries(CHANGE_IDS.map((k) => [k, runSetup(CHANGES[k])])) as Record<
  ChangeId,
  ReturnType<typeof runSetup>
>;

describe('"What if?" for Experiment 37', () => {
  it('the usual practical finds r', () => {
    expect(usual.r).toBeCloseTo(NORMAL.r, 1);
  });

  it('each change does to the balance length what its text says, clearly', () => {
    const want: Record<ChangeId, string> = {
      old: 'lower',
      side: 'higher',
      open: 'higher',
      driver: 'higher',
      hold: 'lower',
      protect: 'same',
    };
    for (const k of CHANGE_IDS) {
      expect(compare(out[k].l, usual.l), k).toBe(want[k]);
      if (want[k] !== 'same') expect(Math.abs(out[k].l - usual.l), k).toBeGreaterThan(2 * CLEAR);
    }
  });

  it('the r found', () => {
    expect(out.old.r).toBeCloseTo(6, 1);
    expect(out.side.r).toBeCloseTo(1, 1);
    expect(out.open.r).toBeCloseTo(0);
    expect(out.driver.r).toBeCloseTo(usual.r, 1);
    expect(out.hold.r).toBeGreaterThan(1.05 * usual.r);
    expect(out.protect.r).toBeCloseTo(usual.r, 1);
  });

  it('with 50 Ω the old cell is nearly as good; with k₁ open R does not matter', () => {
    expect(BOX[0]).toBe(ASKED);
    expect(out.old.readings.at(-1)!.l / usual.readings.at(-1)!.l).toBeGreaterThan(0.9);
    expect(out.old.l / usual.l).toBeLessThan(0.7);
    expect(new Set(out.open.readings.map((x) => x.l)).size).toBe(1);
  });

  it('with the protective resistor in, one division is some centimetres', () => {
    const lab = readyLab(CHANGES.protect);
    lab.state.x = out.protect.l + 3;
    lab.press(true);
    expect(Math.abs(lab.targetDeflection())).toBeLessThan(1);
    lab.setShortProtect(true);
    expect(Math.abs(lab.targetDeflection())).toBeGreaterThan(5);
    expect(POT_PARAMS.protectOhms).toBe(1000);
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

  it('the most power goes to an R equal to r', () => {
    const best = LOADS.reduce((a, b) => (power(b) > power(a) ? b : a));
    expect(best).toBe(CELL.r);
    expect(CELL.r).toBe(NORMAL.r);
  });
});
