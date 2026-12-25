/** The "What if…?" tests of Experiment 21(i) (D94) do what their texts say. */
import { describe, expect, it } from 'vitest';
import {
  CHANGES,
  CHANGE_IDS,
  CLEAR,
  compare,
  NORMAL,
  offCentreDeg,
  readyBench,
  reflectedAt,
  runSetup,
  type ChangeId,
} from '../../src/sim/whatIf21i';
import { ELEMENTS, inSun, RANGE, SUN } from '../../src/experiments/exp21/curious/lines';

const usual = runSetup(NORMAL);
const out = Object.fromEntries(CHANGE_IDS.map((k) => [k, runSetup(CHANGES[k])])) as Record<
  ChangeId,
  ReturnType<typeof runSetup>
>;

describe('"What if?" for Experiment 21(i)', () => {
  it('the usual practical: a turn of 120°, a prism of 60°', () => {
    expect(usual).toEqual({ v1: 120, v2: 120, turned: 120, A: 60 });
  });

  it('each change does to the angle what its text says', () => {
    const want: Record<ChangeId, string> = {
      sharp: 'lower',
      glass: 'same',
      turned: 'same',
      slip: 'higher',
      centre: 'same',
    };
    for (const k of CHANGE_IDS) {
      expect(compare(out[k].turned, usual.turned), k).toBe(want[k]);
      const d = Math.abs(out[k].turned - usual.turned);
      // clear answers, not ones that hang on the limit
      if (want[k] === 'same') expect(d, k).toBeLessThan(CLEAR / 2);
      else expect(d, k).toBeGreaterThan(2 * CLEAR);
    }
  });

  it('the numbers in the texts', () => {
    expect(out.sharp.turned).toBeCloseTo(90, 1);
    expect(out.sharp.A).toBeCloseTo(45, 1);
    expect(out.slip.turned - usual.turned).toBeCloseTo(2, 1);
    expect(out.slip.A - usual.A).toBeCloseTo(1, 1);
    expect(out.centre.v1.toFixed(1)).toBe('118.8');
    expect(out.centre.v2.toFixed(1)).toBe('121.2');
    expect(out.centre.A).toBeCloseTo(60, 1);
    // 1 mm on a circle of 85 mm
    expect(offCentreDeg(1)).toBeCloseTo(0.67, 2);
  });

  it('a prism turned by 10° turns both beams by 20°; a slip of 2° moves the beam by 4°', () => {
    const a = readyBench(NORMAL);
    const b = readyBench(CHANGES.turned);
    for (const k of ['reflectAB', 'reflectAC'] as const)
      expect(reflectedAt(b, k) - reflectedAt(a, k), k).toBeCloseTo(20, 6);
    const before = reflectedAt(a, 'reflectAB');
    a.turnTable(CHANGES.slip.slip);
    expect(reflectedAt(a, 'reflectAB') - before).toBeCloseTo(4, 6);
  });

  it('one thing is different each time', () => {
    for (const k of CHANGE_IDS) {
      const c = CHANGES[k];
      const diff = [
        ...(['table', 'slip'] as const).filter((x) => c[x] !== NORMAL[x]),
        ...Object.keys(c.hidden).filter(
          (x) => JSON.stringify(c.hidden[x as 'A']) !== JSON.stringify(NORMAL.hidden[x as 'A']),
        ),
      ];
      expect(diff, k).toHaveLength(1);
    }
  });

  it('the lines of three elements meet dark lines in sunlight, those of neon do not', () => {
    expect(inSun('hydrogen') && inSun('sodium') && inSun('magnesium')).toBe(true);
    for (const w of ELEMENTS.neon)
      expect(Math.min(...SUN.map((s) => Math.abs(s - w))), String(w)).toBeGreaterThan(3);
    for (const w of [...SUN, ...ELEMENTS.neon]) {
      expect(w).toBeGreaterThan(RANGE[0]);
      expect(w).toBeLessThan(RANGE[1]);
    }
  });
});
