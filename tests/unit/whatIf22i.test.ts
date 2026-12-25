/** The "What if…?" tests of Experiment 22(i) (D94) do what their texts say. */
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
} from '../../src/sim/whatIf22i';
import { eyeF, RETINA_MM } from '../../src/experiments/exp22/curious/eye';

const usual = runSetup(NORMAL);
const out = Object.fromEntries(CHANGE_IDS.map((k) => [k, runSetup(CHANGES[k])])) as Record<
  ChangeId,
  ReturnType<typeof runSetup>
>;

describe('"What if?" for Experiment 22(i)', () => {
  it('the usual practical: object at 40 cm, image at 24 cm, f = −15 cm', () => {
    expect(usual.v).toBeCloseTo(24, 6);
    expect(usual.f).toBeCloseTo(-15, 6);
  });

  it('each change does to the distance what its text says', () => {
    const want: Record<ChangeId, string> = {
      strong: 'lower',
      swap: 'higher',
      window: 'lower',
      half: 'same',
      still: 'higher',
    };
    for (const k of CHANGE_IDS) {
      expect(compare(out[k].v, usual.v), k).toBe(want[k]);
      const d = Math.abs(out[k].v - usual.v);
      if (want[k] === 'same') expect(d, k).toBeLessThan(CLEAR / 2);
      else expect(d, k).toBeGreaterThan(2 * CLEAR);
    }
  });

  it('the numbers in the texts', () => {
    expect(out.strong.f).toBeCloseTo(-10, 1);
    // object and image change places, f stays
    expect(CHANGES.swap.u).toBeCloseTo(usual.v, 6);
    expect(out.swap.v).toBeCloseTo(NORMAL.u, 6);
    expect(out.swap.f).toBeCloseTo(usual.f, 6);
    expect(Math.abs(readyBench(CHANGES.swap).image().m)).toBeGreaterThan(1);
    expect(out.window.v).toBeCloseTo(15, 6);
    expect(out.window.f).toBeCloseTo(-15, 0);
    expect(out.still.v - usual.v).toBeCloseTo(4, 6);
    expect(out.still.f).toBeLessThan(-16);
  });

  it('with the eye still, the tips look together; they part when it moves', () => {
    const b = readyBench(CHANGES.still);
    expect(b.noParallax()).toBe(false);
    expect(Math.abs(b.parallax())).toBeGreaterThan(5);
    expect(readyBench(NORMAL).noParallax()).toBe(true);
  });

  it('one thing is different each time, and all is on the rule but the window', () => {
    for (const k of CHANGE_IDS) {
      const c = CHANGES[k];
      const keys = Object.keys(NORMAL) as (keyof typeof NORMAL)[];
      expect(
        keys.filter((x) => c[x] !== NORMAL[x]),
        k,
      ).toHaveLength(1);
      const b = readyBench(c);
      expect(b.state.search!, k).toBeGreaterThan(5);
      if (k !== 'window') expect(b.state.object, k).toBeLessThan(97);
    }
  });

  it('the eye: f changes by about 1 mm from a far tree to a finger', () => {
    expect(eyeF(Infinity)).toBe(RETINA_MM);
    expect(eyeF(Infinity) - eyeF(250)).toBeCloseTo(1.1, 1);
  });

  it('the phone: a lens of f = 5 mm moves about 0.26 mm from a far hill to 10 cm', () => {
    expect(1 / (1 / 5 - 1 / 100) - 5).toBeCloseTo(0.26, 2);
  });
});
