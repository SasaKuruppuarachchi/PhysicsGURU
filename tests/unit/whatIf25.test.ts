/** The "What if…?" tests of Experiment 25 (D94) do what their texts say. */
import { describe, expect, it } from 'vitest';
import {
  arrived,
  atConstantVolume,
  CHANGES,
  CHANGE_IDS,
  CLEAR,
  compare,
  HILLS_MMHG,
  NORMAL,
  readyLab,
  runSetup,
  tend,
  ZERO_C,
  type ChangeId,
} from '../../src/sim/whatIf25';
import { GasLab } from '../../src/sim/gasLab';
import { GAS_PARAMS, IDEAL_GAMMA } from '../../src/sim/gasParams';

const usual = runSetup(NORMAL);
const out = Object.fromEntries(CHANGE_IDS.map((k) => [k, runSetup(CHANGES[k])])) as Record<
  ChangeId,
  ReturnType<typeof runSetup>
>;

describe('"What if?" for Experiment 25', () => {
  it('the usual practical finds γV within 3 % of the ideal gas', () => {
    expect(Math.abs(usual.gamma / IDEAL_GAMMA - 1)).toBeLessThan(0.03);
  });

  it('each change does to h at 80 °C what its text says', () => {
    const want: Record<ChangeId, string> = {
      more: 'higher',
      bigger: 'same',
      hills: 'higher',
      untouched: 'lower',
      half: 'lower',
      wet: 'higher',
    };
    for (const k of CHANGE_IDS) {
      expect(compare(out[k].h, usual.h), k).toBe(want[k]);
      const d = Math.abs(out[k].h - usual.h);
      if (want[k] === 'same') expect(d, k).toBeLessThan(CLEAR / 2);
      else expect(d, k).toBeGreaterThan(2 * CLEAR);
    }
  });

  it('γV changes with bad technique, not with the gas, the bulb or the place', () => {
    for (const k of ['more', 'bigger', 'hills'] as const)
      expect(out[k].gamma.toFixed(4), k).toBe(usual.gamma.toFixed(4));
    for (const k of ['untouched', 'half'] as const)
      expect(out[k].gamma, k).toBeLessThan(0.75 * usual.gamma);
    expect(out.wet.gamma).toBeGreaterThan(3 * usual.gamma);
  });

  it('the numbers in the texts', () => {
    // 606 mm at 1870 m in the standard atmosphere, and h 150 mm more there
    expect(760 * (1 - 2.25577e-5 * 1870) ** 5.25588).toBeCloseTo(HILLS_MMHG, 0);
    expect(out.hills.h - usual.h).toBeCloseTo(150, 0);
    // the bottle (30 → 5 °C) and the tyre (30 → 60 °C) at constant volume
    const drop = 1 - atConstantVolume(1, 5) / atConstantVolume(1, 30);
    expect(drop).toBeCloseTo(0.08, 2);
    expect(((drop * 101325) / 9.81) * 0.1).toBeGreaterThan(75); // g on 1 cm²
    expect(((drop * 101325) / 9.81) * 0.1).toBeLessThan(90);
    expect(atConstantVolume(1, 60) / atConstantVolume(1, 30) - 1).toBeCloseTo(0.1, 2);
    expect(Math.round(ZERO_C)).toBe(-273);
  });

  it('with a wet bulb the line bends upwards; with dry air it is straight', () => {
    const bend = (c: { theta: number; h: number }[]) => {
      const at = (i: number) => c[i]!.h;
      const m = Math.floor(c.length / 2);
      return at(c.length - 1) - at(m) - (at(m) - at(0));
    };
    expect(bend(out.wet.curve)).toBeGreaterThan(100);
    // (the two halves are not quite equally long)
    expect(Math.abs(bend(usual.curve))).toBeLessThan(8);
  });

  it('one thing is different each time, and M stays on its stand', () => {
    for (const k of CHANGE_IDS) {
      const { hidden, levelled } = CHANGES[k];
      const diff = Object.keys(hidden).filter(
        (x) => hidden[x as 'room'] !== NORMAL.hidden[x as 'room'],
      );
      // the same sealed gas under another atmosphere, and the same bulb partly in the air, are one change
      const one: Partial<Record<ChangeId, string[]>> = {
        hills: ['atmosphere', 'sealedAboveMm'],
        half: ['bulbCm3', 'deadCm3'],
        untouched: [],
      };
      expect(diff, k).toEqual(one[k] ?? [expect.any(String)]);
      expect(levelled, k).toBe(k !== 'untouched');
      const lab = readyLab(CHANGES[k]);
      while (!arrived(lab)) {
        tend(lab, CHANGES[k]);
        lab.advance(1);
      }
      expect(lab.state.limb, k).toBeLessThan(GAS_PARAMS.limbRange[1]);
      expect(lab.mistakes(), k).toEqual([]);
    }
    expect(CHANGES.hills.hidden.atmosphere + CHANGES.hills.hidden.sealedAboveMm).toBe(
      NORMAL.hidden.atmosphere + NORMAL.hidden.sealedAboveMm,
    );
  });

  it('a wet bulb keeps its drop through a snapshot', () => {
    const lab = readyLab(CHANGES.wet);
    const copy = new GasLab({ seed: 25 });
    copy.restore(lab.snapshot());
    expect(copy.levelDifference()).toBeCloseTo(lab.levelDifference(), 6);
  });
});
