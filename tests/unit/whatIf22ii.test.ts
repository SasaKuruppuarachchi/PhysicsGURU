/** The "What if…?" tests of Experiment 22(ii) (D94) do what their texts say. */
import { describe, expect, it } from 'vitest';
import {
  CHANGES,
  CHANGE_IDS,
  CLEAR,
  compare,
  NORMAL,
  readyBench,
  runSetup,
  type ChangeId,
} from '../../src/sim/whatIf22ii';

const usual = runSetup(NORMAL);
const out = Object.fromEntries(CHANGE_IDS.map((k) => [k, runSetup(CHANGES[k])])) as Record<
  ChangeId,
  ReturnType<typeof runSetup>
>;

describe('"What if?" for Experiment 22(ii)', () => {
  it('the usual practical: object at 12 cm, image at 7.5 cm, f = 20 cm', () => {
    expect(usual.v).toBeCloseTo(7.5, 6);
    expect(usual.f).toBeCloseTo(20, 6);
    expect(readyBench(NORMAL).image().real).toBe(false);
  });

  it('each change does to the distance what its text says', () => {
    const want: Record<ChangeId, string> = {
      far: 'higher',
      two: 'lower',
      convex: 'higher',
      mirror: 'same',
      push: 'lower',
    };
    for (const k of CHANGE_IDS) {
      expect(compare(out[k].v, usual.v), k).toBe(want[k]);
      const d = Math.abs(out[k].v - usual.v);
      if (want[k] === 'same') expect(d, k).toBeLessThan(CLEAR / 2);
      else expect(d, k).toBeGreaterThan(2 * CLEAR);
    }
  });

  it('the numbers in the texts', () => {
    expect(CHANGES.far.u / NORMAL.u).toBe(2.5);
    expect(out.far.f).toBeCloseTo(20, 6);
    expect(Math.abs(out.two.f - 10)).toBeLessThan(0.3);
    expect(out.convex.f).toBeCloseTo(-20, 6);
    // the convex lens is a magnifying glass here
    const image = readyBench(CHANGES.convex).image();
    expect(image.real).toBe(false);
    expect(image.m).toBeGreaterThan(1);
    expect(usual.v - out.push.v).toBeCloseTo(2, 6);
    expect(out.push.f / usual.f).toBeCloseTo(0.5, 1);
  });

  it('with the mirror 4 cm farther, pin B moves by 8 cm and y grows by 4 cm', () => {
    const a = readyBench(NORMAL).state;
    const b = readyBench(CHANGES.mirror).state;
    expect(a.pinB! - b.pinB!).toBeCloseTo(8, 6);
    expect(b.mirror! - b.pinB! - (a.mirror! - a.pinB!)).toBeCloseTo(4, 6);
  });

  it('however far the object goes, the image stays within f', () => {
    for (const u of [50, 500, 50000])
      expect(readyBench({ ...NORMAL, u }).image().v).toBeLessThan(NORMAL.f);
    expect(readyBench({ ...NORMAL, u: 50000 }).image().v).toBeCloseTo(20, 1);
  });

  it('one thing is different each time, and all is on the rule', () => {
    for (const k of CHANGE_IDS) {
      const c = CHANGES[k];
      const keys = (Object.keys(NORMAL) as (keyof typeof NORMAL)[]).filter(
        (x) => c[x] !== NORMAL[x],
      );
      // a convex lens has the other sign of f in this practical: together they are the lens
      expect(new Set(keys.map((x) => (x === 'kind' || x === 'f' ? 'lens' : x))).size, k).toBe(1);
      const b = readyBench(c);
      expect(b.state.pinB!, k).toBeGreaterThan(2);
      expect(b.noParallax(), k).toBe(true);
    }
  });

  it('the home test: 20 cm from the eye a concave lens moves the picture its own way', () => {
    // where the ray from a far point on the axis to the eye crosses a lens that is `s` aside:
    // the lens bends it by (y − s)/f, and it must arrive at the eye, `d` behind the lens
    const crossing = (power: number, d: number, s: number) => (power * s) / (power - 1 / d);
    for (const dioptres of [1, 2, 4]) {
      expect(crossing(-dioptres, 0.2, 0.01), `−${dioptres}`).toBeGreaterThan(0);
      expect(crossing(dioptres, 0.2, 0.01), `+${dioptres}`).toBeLessThan(0);
    }
  });
});
