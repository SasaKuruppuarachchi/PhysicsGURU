/** The "What if…?" tests of Experiment 26 (D94) do what their texts say. */
import { describe, expect, it } from 'vitest';
import {
  CHANGES,
  CHANGE_IDS,
  CLEAR,
  compare,
  HILLS_M,
  NORMAL,
  readyLab,
  runSetup,
  type ChangeId,
} from '../../src/sim/whatIf26';
import { MATERIALS } from '../../src/sim/materials';
import { steamTemperature } from '../../src/sim/environment';
import { PARAMS } from '../../src/sim/params';
import { MOLE } from '../../src/experiments/exp26/curious/mole';

const usual = runSetup(NORMAL);
const out = Object.fromEntries(CHANGE_IDS.map((k) => [k, runSetup(CHANGES[k])])) as Record<
  ChangeId,
  ReturnType<typeof runSetup>
>;

describe('"What if?" for Experiment 26', () => {
  it('the usual practical finds the S of copper within 4 %', () => {
    expect(Math.abs(usual.S / MATERIALS.copper.S - 1)).toBeLessThan(0.04);
  });

  it('each change does to the final temperature what its text says', () => {
    const want: Record<ChangeId, string> = {
      aluminium: 'higher',
      water: 'lower',
      hills: 'lower',
      slow: 'lower',
      still: 'lower',
      brass: 'same',
    };
    for (const k of CHANGE_IDS) expect(compare(out[k].peak, usual.peak), k).toBe(want[k]);
    // clear answers, not ones that hang on the limit
    for (const k of CHANGE_IDS)
      if (want[k] !== 'same')
        expect(Math.abs(out[k].peak - usual.peak), k).toBeGreaterThan(2 * CLEAR);
  });

  it('S changes with the metal and with bad technique, not with the water or the place', () => {
    expect(out.aluminium.S).toBeGreaterThan(2 * usual.S);
    for (const k of ['water', 'hills'] as const)
      expect(Math.abs(out[k].S / usual.S - 1), k).toBeLessThan(0.01);
    for (const k of ['slow', 'still'] as const) expect(out[k].S, k).toBeLessThan(0.95 * usual.S);
  });

  it('the numbers in the texts: 94 °C in the hills, still warming after 3 minutes', () => {
    expect(Math.round(steamTemperature(HILLS_M))).toBe(94);
    expect(out.still.peakT).toBeGreaterThan(175);
  });

  it('one thing is different each time, and nothing runs over', () => {
    for (const k of CHANGE_IDS) {
      const { hidden, ...rest } = CHANGES[k];
      const { hidden: h0, ...r0 } = NORMAL;
      const metal = new Set(['material', 'S', 'tauMix']); // together they are the metal
      const diff = [
        ...Object.keys(rest).filter((x) => rest[x as 'water'] !== r0[x as 'water']),
        ...Object.keys(hidden)
          .filter((x) => hidden[x as 'S'] !== h0[x as 'S'])
          .map((x) => (metal.has(x) ? 'metal' : x)),
      ];
      expect([...new Set(diff)], k).toHaveLength(1);
      const lab = readyLab(CHANGES[k]);
      lab.transfer(CHANGES[k].fall);
      expect(lab.state.spilledMass, k).toBe(0);
      expect(lab.gapBelowRim(), k).toBeGreaterThan(PARAMS.overfillGap);
    }
  });

  it('S × the mass of one mole is near 25 J K⁻¹ for the four metals', () => {
    for (const { id, kg } of MOLE) expect(Math.abs(MATERIALS[id].S * kg - 25), id).toBeLessThan(2);
  });
});
