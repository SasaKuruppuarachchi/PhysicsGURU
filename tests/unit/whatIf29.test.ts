/** The "What if…?" tests of Experiment 29 (D94) do what their texts say. */
import { describe, expect, it } from 'vitest';
import {
  act,
  CHANGES,
  CHANGE_IDS,
  CLEAR,
  compare,
  NORMAL,
  readyLab,
  ROOM,
  runSetup,
  STEAM_S,
  type ChangeId,
} from '../../src/sim/whatIf29';
import { S_WATER } from '../../src/sim/materials';
import { STEAM_PARAMS } from '../../src/sim/steamParams';
import { BONDS } from '../../src/experiments/exp29/curious/bonds';

const usual = runSetup(NORMAL);
const out = Object.fromEntries(CHANGE_IDS.map((k) => [k, runSetup(CHANGES[k])])) as Record<
  ChangeId,
  ReturnType<typeof runSetup>
>;

describe('"What if?" for Experiment 29', () => {
  it('the usual practical finds L within 2 %, from 5 °C below the room to 5 °C above', () => {
    expect(Math.abs(usual.L / STEAM_PARAMS.latentHeat - 1)).toBeLessThan(0.02);
    expect(ROOM - NORMAL.theta1).toBe(5);
    expect(Math.abs(usual.peak - ROOM - 5)).toBeLessThan(0.6);
  });

  it('each change does to the highest temperature what its text says', () => {
    const want: Record<ChangeId, string> = {
      boiling: 'lower',
      strong: 'higher',
      high: 'lower',
      early: 'lower',
      warm: 'higher',
      less: 'higher',
    };
    for (const k of CHANGE_IDS) {
      expect(compare(out[k].peak, usual.peak), k).toBe(want[k]);
      // clear answers, not ones that hang on the limit
      expect(Math.abs(out[k].peak - usual.peak), k).toBeGreaterThan(2 * CLEAR);
    }
  });

  it('L is too small or too large where the text says so, and the same with less water', () => {
    expect(Math.abs(out.less.L / usual.L - 1)).toBeLessThan(0.02);
    expect(out.boiling.L).toBeLessThan(0.05 * usual.L);
    expect(out.strong.L).toBeLessThan(0.95 * usual.L);
    expect(out.early.L / usual.L).toBeCloseTo(0.95, 2);
    expect(out.warm.L).toBeLessThan(0.98 * usual.L);
    expect(out.warm.L).toBeGreaterThan(0.95 * usual.L);
    expect(out.high.L).toBeGreaterThan(1.1 * usual.L);
  });

  it('the numbers in the texts', () => {
    // boiling water: the same mass, less than 2 °C against 10 °C
    expect(out.boiling.steam).toBeCloseTo(usual.steam, 1);
    expect(out.boiling.peak - NORMAL.theta1).toBeLessThan(2);
    expect(Math.round(usual.peak - NORMAL.theta1)).toBe(10);
    // without ice: 10 °C above the room
    expect(Math.round(out.warm.peak - ROOM)).toBe(10);
    // about two thirds of the water
    const water = (s: typeof NORMAL) => readyLab(s).state.waterMass;
    expect(water(CHANGES.less) / water(NORMAL)).toBeCloseTo(2 / 3, 1);
    // on skin at about 35 °C, for 1 g: 2260, 2500 and 270 J, 9 times
    const cooling = (S_WATER * (100 - 35)) / 1000;
    const steam = STEAM_PARAMS.latentHeat / 1000 + cooling;
    expect(cooling).toBeCloseTo(270, -1);
    expect(steam / 100).toBeCloseTo(25, 0);
    expect(Math.round(steam / cooling)).toBe(9);
  });

  it('the strong flame boils over, the usual one does not', () => {
    for (const s of [NORMAL, CHANGES.strong]) {
      const lab = readyLab(s);
      for (; lab.state.t < STEAM_S; lab.step()) act(lab, s);
      expect(lab.state.log.boilOverS > 0).toBe(s === CHANGES.strong);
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

  it('L gives nearly two hydrogen bonds for each molecule', () => {
    expect(BONDS).toBeGreaterThan(1.6);
    expect(BONDS).toBeLessThan(2.2);
  });
});
