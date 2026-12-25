/** The "What if…?" tests of Experiment 31 (D94) do what their texts say. */
import { describe, expect, it } from 'vitest';
import {
  CHANGES,
  CHANGE_IDS,
  CLEAR,
  compare,
  K_COPPER,
  K_STAINLESS,
  NORMAL,
  readyLab,
  runSetup,
  WATCH_S,
  type ChangeId,
} from '../../src/sim/whatIf31';
import { SEARLE_PARAMS } from '../../src/sim/searleParams';
import { METALS } from '../../src/experiments/exp31/curious/metals';

const usual = runSetup(NORMAL);
const out = Object.fromEntries(CHANGE_IDS.map((k) => [k, runSetup(CHANGES[k])])) as Record<
  ChangeId,
  ReturnType<typeof runSetup>
>;

describe('"What if?" for Experiment 31', () => {
  it('the usual practical is steady after 40 minutes and finds k within 2 %', () => {
    expect(WATCH_S / 60).toBe(40);
    expect(usual.steady).toBe(true);
    expect(Math.abs(usual.k / K_COPPER - 1)).toBeLessThan(0.02);
  });

  it('each change does to θ₃ what its text says', () => {
    const want: Record<ChangeId, string> = {
      steel: 'lower',
      flow: 'lower',
      flame: 'same',
      thin: 'lower',
      mercury: 'same',
    };
    for (const k of CHANGE_IDS) {
      const d = Math.abs(out[k].t3 - usual.t3);
      expect(compare(out[k].t3, usual.t3), k).toBe(want[k]);
      // clear answers, not ones that hang on the limit
      if (want[k] === 'same') expect(d, k).toBeLessThan(CLEAR / 10);
      else expect(d, k).toBeGreaterThan(2 * CLEAR);
    }
  });

  it('k is the same with another flow, flame or thickness, and wrong where the text says so', () => {
    for (const k of ['flow', 'flame', 'thin'] as const)
      expect(Math.abs(out[k].k / usual.k - 1), k).toBeLessThan(0.01);
    expect(out.steel.steady).toBe(false);
    expect(out.steel.k).toBeLessThan(0.9 * K_STAINLESS);
    expect(out.mercury.k).toBeGreaterThan(1.1 * usual.k);
    expect(out.mercury.t1).toBeLessThan(usual.t1 - 2 * CLEAR);
    expect(out.mercury.t2).toBeLessThan(usual.t2 - 2 * CLEAR);
    expect(out.mercury.t1 - out.mercury.t2).toBeLessThan(usual.t1 - usual.t2 - CLEAR);
  });

  it('the strong flame is only quicker, and boils over', () => {
    const early = (o: typeof usual) => o.curve.find((p) => p.t >= 600)!.theta;
    expect(early(out.flame)).toBeGreaterThan(early(usual) + 2 * CLEAR);
    const lab = readyLab(CHANGES.flame);
    lab.advance(60);
    expect(lab.state.gen.log.boilOverS).toBeGreaterThan(0);
  });

  it('a steel rod would need hours', () => {
    const { length, density, specificHeat } = SEARLE_PARAMS;
    const tau = (length ** 2 * density * specificHeat) / (K_STAINLESS * 2.47);
    expect(tau / 3600).toBeGreaterThan(1);
  });

  it('the coarser rod gives the same readings as the practical’s own', () => {
    for (const s of [NORMAL, CHANGES.steel]) {
      const a = runSetup(s);
      const b = runSetup(s, {});
      expect(Math.abs(a.t3 - b.t3)).toBeLessThan(0.05);
      expect(Math.abs(a.t1 - b.t1)).toBeLessThan(0.05);
      expect(Math.abs(a.k - b.k)).toBeLessThan(1);
    }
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

  it('k ÷ σ of the five metals stays between 54 and 78, while k itself grows nearly 12 times', () => {
    const r = METALS.map((m) => m.k / m.sigma);
    expect(Math.min(...r)).toBeGreaterThan(54);
    expect(Math.max(...r)).toBeLessThan(78);
    const k = METALS.map((m) => m.k);
    expect(Math.max(...k) / Math.min(...k)).toBeCloseTo(11.7, 1);
  });
});
