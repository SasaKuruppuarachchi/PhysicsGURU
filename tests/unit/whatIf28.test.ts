/** The "What if…?" tests of Experiment 28 (D94) do what their texts say. */
import { describe, expect, it } from 'vitest';
import {
  CHANGES,
  CHANGE_IDS,
  CLEAR,
  compare,
  LIFT_KM,
  NORMAL,
  readyLab,
  runSetup,
  runToEnd,
  type ChangeId,
} from '../../src/sim/whatIf28';
import { ICE_PARAMS } from '../../src/sim/iceParams';
import { S_WATER } from '../../src/sim/materials';

const usual = runSetup(NORMAL);
const out = Object.fromEntries(CHANGE_IDS.map((k) => [k, runSetup(CHANGES[k])])) as Record<
  ChangeId,
  ReturnType<typeof runSetup>
>;
const end = (k: ChangeId) => {
  const lab = readyLab(CHANGES[k]);
  runToEnd(lab, CHANGES[k]);
  return lab;
};

describe('"What if?" for Experiment 28', () => {
  it('the usual practical finds L within 1 %, as far below the room as it began above', () => {
    expect(Math.abs(usual.L / ICE_PARAMS.latentHeat - 1)).toBeLessThan(0.01);
    const { roomTemp } = NORMAL.hidden;
    expect(roomTemp - usual.low).toBeCloseTo(NORMAL.start - roomTemp, 0);
  });

  it('each change does to the lowest temperature what its text says', () => {
    const want: Record<ChangeId, string> = {
      cold: 'higher',
      crushed: 'same',
      wet: 'higher',
      room: 'lower',
      more: 'lower',
    };
    for (const k of CHANGE_IDS) {
      expect(compare(out[k].low, usual.low), k).toBe(want[k]);
      const d = Math.abs(out[k].low - usual.low);
      if (want[k] === 'same') expect(d, k).toBeLessThan(CLEAR / 2);
      else expect(d, k).toBeGreaterThan(2 * CLEAR);
    }
  });

  it('L does not care how small the ice is; the other changes make it too small', () => {
    expect(Math.abs(out.crushed.L / usual.L - 1)).toBeLessThan(0.01);
    expect(out.crushed.lowT).toBeLessThan(usual.lowT);
    for (const k of ['wet', 'room', 'more'] as const)
      expect(out[k].L, k).toBeLessThan(0.93 * usual.L);
    expect(out.cold.L).toBeLessThan(0.15 * usual.L);
  });

  it('dew forms with twice the ice, and only then', () => {
    for (const k of CHANGE_IDS)
      expect(end(k).state.log.dewMax > ICE_PARAMS.dewTagMass, k).toBe(k === 'more');
    expect(end('more').wallWet).toBe(true);
  });

  it('the numbers in the texts', () => {
    expect(ICE_PARAMS.latentHeat).toBe(334000);
    expect(ICE_PARAMS.latentHeat / S_WATER).toBeCloseTo(80, -0.5);
    expect(Math.round(LIFT_KM)).toBe(34);
    expect(LIFT_KM / 8.85).toBeGreaterThan(3.8);
    expect(LIFT_KM / 8.85).toBeLessThan(4);
    // molecules in a gram of ice
    expect(6.022e23 / 18.015).toBeCloseTo(3.3e22, -21);
  });

  it('one thing is different each time', () => {
    for (const k of CHANGE_IDS) {
      const c = CHANGES[k];
      const diff = Object.keys(c).filter((x) => c[x as 'water'] !== NORMAL[x as 'water']);
      // crushed: the same mass each time, in more bits
      expect(diff, k).toEqual(k === 'crushed' ? ['piece', 'together'] : [expect.any(String)]);
    }
    const once = (s: { piece: number; together: number }) => s.piece * s.together;
    expect(once(CHANGES.crushed)).toBeCloseTo(once(NORMAL), 12);
  });
});
