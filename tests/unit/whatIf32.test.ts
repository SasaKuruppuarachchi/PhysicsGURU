/** The "What if…?" tests of Experiment 32 (D94) do what their texts say, and its page's numbers. */
import { describe, expect, it } from 'vitest';
import {
  CHANGES,
  CHANGE_IDS,
  CLEAR,
  compare,
  NORMAL,
  runSetup,
  type ChangeId,
} from '../../src/sim/whatIf32';
import { VI_PARAMS } from '../../src/sim/viParams';
import { ARM, SOURCES } from '../../src/experiments/exp32/curious/sources';

const usual = runSetup(NORMAL);
const out = Object.fromEntries(CHANGE_IDS.map((k) => [k, runSetup(CHANGES[k])])) as Record<
  ChangeId,
  ReturnType<typeof runSetup>
>;

describe('"What if?" for Experiment 32', () => {
  it('the usual practical finds r and E', () => {
    expect(Math.abs(usual.r - NORMAL.r)).toBeLessThan(0.05);
    expect(Math.abs(usual.E - NORMAL.E)).toBeLessThan(0.01);
  });

  it('each change does to the current what its text says, clearly', () => {
    const want: Record<ChangeId, string> = {
      old: 'lower',
      row: 'higher',
      last: 'same',
      noR1: 'higher',
      hold: 'lower',
    };
    for (const k of CHANGE_IDS) {
      expect(compare(out[k].I, usual.I), k).toBe(want[k]);
      if (want[k] !== 'same') expect(Math.abs(out[k].I - usual.I), k).toBeGreaterThan(2 * CLEAR);
    }
  });

  it('the r found: the old cell 5 Ω, two cells the double, a held key about the double', () => {
    expect(out.old.r).toBeCloseTo(5, 0);
    expect(out.row.r / usual.r).toBeCloseTo(2, 0);
    expect(out.row.E / usual.E).toBeCloseTo(2, 1);
    expect(out.last.r).toBe(usual.r);
    expect(Math.abs(out.noR1.r - usual.r)).toBeLessThan(0.05);
    expect(out.hold.r / usual.r).toBeGreaterThan(1.8);
    expect(out.hold.r / usual.r).toBeLessThan(2.2);
  });

  it('two cells do not quite double the current; without R₁ the needle is at its stop', () => {
    expect(out.row.I).toBeGreaterThan(1.8 * usual.I);
    expect(out.row.I).toBeLessThan(1.95 * usual.I);
    const scale = VI_PARAMS.ammeterRanges[1];
    for (const k of ['old', 'row', 'last', 'hold'] as const)
      expect(out[k].I, k).toBeLessThan(scale);
    expect(out.noR1.I).toBeGreaterThan(VI_PARAMS.stopHigh * scale);
    expect(Math.round(out.noR1.I / 10)).toBeCloseTo(30, -1);
  });

  it('one thing is different each time', () => {
    for (const k of CHANGE_IDS) {
      const s = CHANGES[k];
      const parts = [
        s.E !== NORMAL.E || s.r !== NORMAL.r, // the cell, or two of them
        s.wires !== NORMAL.wires || s.R1 !== NORMAL.R1, // the wires, and what they leave out
        s.press !== NORMAL.press,
      ];
      expect(parts.filter(Boolean), k).toHaveLength(1);
    }
  });

  it('the numbers of the puzzle and of the table with the eel', () => {
    const [aa, car, eel] = SOURCES;
    expect(8 * aa.r).toBeCloseTo(1.6);
    expect(12 / (8 * aa.r)).toBeLessThan(8);
    expect(aa.E / aa.r).toBeGreaterThan(7);
    expect(car.E / car.r).toBeGreaterThan(1000);
    expect(eel.E / eel.r).toBeLessThan(aa.E / aa.r);
    expect([eel.E, eel.r, eel.r + ARM]).toEqual([382, 450, 2450]);
    expect(eel.E / (eel.r + ARM)).toBeCloseTo(0.16, 2);
    // the paper's 0.09 A, for a smaller eel with the water in the way, is less
    expect(eel.E / (eel.r + ARM)).toBeGreaterThan(0.09);
    expect(aa.E / (aa.r + ARM)).toBeLessThan(0.001);
  });
});
