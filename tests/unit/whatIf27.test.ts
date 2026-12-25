/** The "What if…?" tests of Experiment 27 (D94) do what their texts say. */
import { describe, expect, it } from 'vitest';
import {
  aboveRoom,
  CHANGES,
  CHANGE_IDS,
  CLEAR,
  compare,
  NORMAL,
  readyLab,
  runSetup,
  START_C,
  type ChangeId,
} from '../../src/sim/whatIf27';

const usual = runSetup(NORMAL);
const out = Object.fromEntries(CHANGE_IDS.map((k) => [k, runSetup(CHANGES[k])])) as Record<
  ChangeId,
  ReturnType<typeof runSetup>
>;

describe('"What if?" for Experiment 27', () => {
  it('the usual practical finds the S of the oil within 2 %', () => {
    expect(Math.abs(usual.S / NORMAL.hidden.liquidS - 1)).toBeLessThan(0.02);
  });

  it('each change does to the temperature after 5 minutes what its text says', () => {
    const want: Record<ChangeId, string> = {
      water: 'higher',
      fan: 'lower',
      half: 'lower',
      black: 'lower',
      lid: 'same',
      still: 'higher',
    };
    for (const k of CHANGE_IDS) {
      expect(compare(out[k].temp, usual.temp), k).toBe(want[k]);
      const d = Math.abs(out[k].temp - usual.temp);
      if (want[k] === 'same') expect(d, k).toBeLessThan(CLEAR / 2);
      else expect(d, k).toBeGreaterThan(2 * CLEAR);
    }
  });

  it('S stays with the wind and the colour, and is too large with bad technique', () => {
    for (const k of ['fan', 'black'] as const)
      expect(Math.abs(out[k].S / usual.S - 1), k).toBeLessThan(0.005);
    for (const k of ['half', 'lid', 'still'] as const)
      expect(out[k].S, k).toBeGreaterThan(1.03 * usual.S);
    expect(out.water.S).toBeCloseTo(4200, -1);
  });

  it('even a black wall gives most of its heat to the moving air', () => {
    const lab = readyLab(CHANGES.black);
    lab.advance(300);
    const { convection, radiation } = lab.state.log!.energy;
    expect(radiation).toBeGreaterThan(0);
    expect(convection).toBeGreaterThan(5 * radiation);
  });

  it('one thing is different each time, and the clock starts at the same temperature', () => {
    for (const k of CHANGE_IDS) {
      const { hidden, ...rest } = CHANGES[k];
      const diff = [
        ...Object.keys(rest).filter((x) => rest[x as 'fan'] !== NORMAL[x as 'fan']),
        ...Object.keys(hidden).filter(
          (x) => hidden[x as 'liquidS'] !== NORMAL.hidden[x as 'liquidS'],
        ),
      ];
      expect(diff, k).toHaveLength(1);
      expect(readyLab(CHANGES[k]).thermometerTemp, k).toBeCloseTo(START_C, 1);
    }
  });

  it('every 2 minutes the same share of the difference is left', () => {
    const rows = aboveRoom().map((r) => Number(r.above.toFixed(1)));
    expect(rows).toHaveLength(5);
    const shares = rows.slice(1).map((a, i) => a / rows[i]!);
    for (const s of shares) expect(Math.abs(s - shares[0]!)).toBeLessThan(0.015);
  });
});
