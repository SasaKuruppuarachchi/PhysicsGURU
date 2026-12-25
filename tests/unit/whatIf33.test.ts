/** The "What if…?" tests of Experiment 33 (D94) do what their texts say. */
import { describe, expect, it } from 'vitest';
import {
  CHANGES,
  CHANGE_IDS,
  CLEAR,
  compare,
  hunt,
  needleAt,
  NORMAL,
  readyBridge,
  runSetup,
  type ChangeId,
} from '../../src/sim/whatIf33';
import { BRIDGE_PARAMS } from '../../src/sim/bridgeParams';
import { errorOf, PLACES } from '../../src/experiments/exp33/curious/error';

const usual = runSetup(NORMAL);
const out = Object.fromEntries(CHANGE_IDS.map((k) => [k, runSetup(CHANGES[k])])) as Record<
  ChangeId,
  ReturnType<typeof runSetup>
>;

describe('"What if?" for Experiment 33', () => {
  it('the usual practical finds R within 2 % near the middle of the wire', () => {
    expect(Math.abs(usual.R / NORMAL.R - 1)).toBeLessThan(0.02);
    expect(usual.l).toBeGreaterThan(30);
    expect(usual.l).toBeLessThan(70);
  });

  it('each change does to the balance length what its text says', () => {
    const want: Record<ChangeId, string> = {
      thick: 'higher',
      cells: 'same',
      swap: 'higher',
      far: 'lower',
      bare: 'same',
      drag: 'lower',
    };
    for (const k of CHANGE_IDS) {
      expect(compare(out[k].l, usual.l), k).toBe(want[k]);
      const d = Math.abs(out[k].l - usual.l);
      if (want[k] === 'same') expect(d, k).toBe(0);
      else expect(d, k).toBeGreaterThan(5 * CLEAR);
    }
  });

  it('the numbers in the texts', () => {
    // twice the diameter: a quarter of R
    expect(CHANGES.thick.R).toBe(1.5);
    expect(Math.abs(out.thick.R - 1.5)).toBeLessThan(0.02);
    // both ways round: nearly the same R, and the mean is closer to 6.00 Ω
    expect(Math.abs(out.swap.R / usual.R - 1)).toBeLessThan(0.03);
    const off = (R: number) => Math.abs(R - NORMAL.R);
    const mean = (usual.R + out.swap.R) / 2;
    expect(off(mean)).toBeLessThan(Math.min(off(usual.R), off(out.swap.R)));
    // near the end: almost 7 % too large
    expect(out.far.R / NORMAL.R).toBeGreaterThan(1.06);
    expect(out.far.R / NORMAL.R).toBeLessThan(1.07);
    // dragged: about 15 % too large
    expect(Math.abs(out.drag.R / NORMAL.R - 1.15)).toBeLessThan(0.01);
  });

  it('two cells move the needle further; without the protective resistor it is at its stop', () => {
    const at = (k: ChangeId | null, x: number) =>
      Math.abs(needleAt(readyBridge(k ? CHANGES[k] : NORMAL), x));
    for (const x of [10, 20, 60, 80]) expect(at('cells', x), `${x}`).toBeGreaterThan(at(null, x));
    let stopped = 0;
    for (let x = 1; x < 100; x++) if (at('bare', x) === BRIDGE_PARAMS.fullScale) stopped++;
    expect(stopped).toBeGreaterThan(90);
  });

  it('the search ends on the balance point and stays short', () => {
    for (const s of [NORMAL, ...Object.values(CHANGES)]) {
      const lab = readyBridge(s);
      const xs = hunt(lab);
      expect(xs.length).toBeLessThanOrEqual(11);
      expect(Math.abs(needleAt(lab, xs[xs.length - 1]!))).toBeLessThan(0.1);
    }
  });

  it('one thing is different each time', () => {
    for (const k of CHANGE_IDS) {
      const s = CHANGES[k] as typeof NORMAL;
      const diff = Object.keys(NORMAL).filter((x) => s[x as 'R'] !== NORMAL[x as 'R']);
      expect(diff, k).toHaveLength(1);
    }
  });

  it('1 mm wrong: 0.4 % in the middle, almost three times as much at 10 cm', () => {
    expect(errorOf(50)).toBeCloseTo(0.4, 5);
    expect(errorOf(10) / errorOf(50)).toBeGreaterThan(2.6);
    expect(Math.min(...PLACES.map(errorOf))).toBe(errorOf(50));
    // the same as reading a real length 1 mm wrong
    const R = (l: number) => (100 - l) / l;
    for (const l of PLACES)
      expect(Math.abs(R(l + 0.05) - R(l - 0.05)) / R(l)).toBeCloseTo(errorOf(l) / 100, 5);
  });

  it('1/137: empty space over twice the natural resistance (CODATA 2022)', () => {
    expect((2 * 25812.807) / 376.73).toBeCloseTo(137.036, 3);
  });
});
