/** The "What if…?" tests of Experiment 30 (D94) do what their texts say. */
import { describe, expect, it } from 'vitest';
import {
  CHANGES,
  CHANGE_IDS,
  CLEAR,
  compare,
  dull,
  NORMAL,
  readyLab,
  runSetup,
  script,
  USUAL_RH,
  WATCH_S,
  type ChangeId,
  type Setup,
} from '../../src/sim/whatIf30';
import { svpInverse } from '../../src/sim/vapour';
import { cloudBase } from '../../src/experiments/exp30/curious/cloud';

const usual = runSetup(NORMAL);
const out = Object.fromEntries(CHANGE_IDS.map((k) => [k, runSetup(CHANGES[k])])) as Record<
  ChangeId,
  ReturnType<typeof runSetup>
>;
const piecesToDew = (s: Setup): number => {
  const lab = readyLab(s);
  for (const act = script(s); !dull(lab); lab.step()) act(lab);
  return lab.state.log.piecesAdded;
};

describe('"What if?" for Experiment 30', () => {
  it('the usual practical finds the dew point and the humidity', () => {
    const T = (usual.T1 + usual.T2) / 2;
    expect(Math.abs(T - svpInverse(NORMAL.vapour))).toBeLessThan(0.3);
    expect(Math.abs(usual.RH - 100 * USUAL_RH)).toBeLessThan(2);
  });

  it('each change does to the temperature of the dew what its text says', () => {
    const want: Record<ChangeId, string> = {
      rain: 'higher',
      hot: 'same',
      breath: 'higher',
      fast: 'lower',
      water: 'same',
    };
    for (const k of CHANGE_IDS) {
      const d = Math.abs(out[k].T2 - usual.T2);
      expect(compare(out[k].T2, usual.T2), k).toBe(want[k]);
      // clear answers, not ones that hang on the limit
      if (want[k] === 'same') expect(d, k).toBeLessThan(CLEAR / 2);
      else expect(d, k).toBeGreaterThan(2 * CLEAR);
    }
  });

  it('the humidity: right after rain and in the hot room, far too high from breath', () => {
    expect(Math.abs(out.rain.RH - 85)).toBeLessThan(2);
    expect(out.hot.RH).toBeLessThan(usual.RH - 10);
    expect(out.breath.RH).toBeGreaterThan(usual.RH + 10);
    expect(Math.abs(out.water.RH - usual.RH)).toBeLessThan(0.5);
  });

  it('the numbers in the texts', () => {
    expect(piecesToDew(CHANGES.rain)).toBe(2);
    expect(piecesToDew(NORMAL)).toBe(5);
    expect(piecesToDew(CHANGES.water)).toBeGreaterThan(5);
    expect(out.water.t2).toBeGreaterThan(1.2 * usual.t2);
    // eight pieces: about 3 °C below the dew point
    expect(Math.round(svpInverse(NORMAL.vapour) - out.fast.T2)).toBe(3);
    // the mist of breath is gone in a few seconds
    expect(out.breath.t1 - out.breath.t2).toBeLessThan(8);
    expect(out.breath.T2).toBeGreaterThan(svpInverse(NORMAL.vapour) + 2);
  });

  it('one thing is different each time, nothing runs over, and the wall dulls while watched', () => {
    for (const k of CHANGE_IDS) {
      const keys = Object.keys(NORMAL) as (keyof typeof NORMAL)[];
      expect(
        keys.filter((x) => CHANGES[k][x] !== NORMAL[x]),
        k,
      ).toHaveLength(1);
      expect(out[k].t2, k).toBeLessThan(WATCH_S);
      const lab = readyLab(CHANGES[k]);
      const act = script(CHANGES[k]);
      for (; lab.state.t < WATCH_S; lab.step()) act(lab);
      expect(lab.fillShare(), k).toBeLessThan(1);
    }
  });

  it('puffy clouds begin 125 m higher for every °C, 750 m on the usual day', () => {
    expect(cloudBase(23)).toBe(750);
    expect(cloudBase(22) - cloudBase(23)).toBe(125);
  });
});
