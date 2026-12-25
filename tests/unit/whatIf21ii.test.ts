/** The "What if…?" tests of Experiment 21(ii) (D94) do what their texts say. */
import { describe, expect, it } from 'vitest';
import {
  CHANGES,
  CHANGE_IDS,
  CLEAR,
  compare,
  findMinimum,
  NORMAL,
  outAt,
  placedBench,
  runSetup,
  type ChangeId,
} from '../../src/sim/whatIf21ii';
import { minDeviationDeg } from '../../src/sim/spectroCalc';
import { bowOf, dropRay } from '../../src/experiments/exp21/curious/drop';

const usual = runSetup(NORMAL);
const out = Object.fromEntries(CHANGE_IDS.map((k) => [k, runSetup(CHANGES[k])])) as Record<
  ChangeId,
  ReturnType<typeof runSetup>
>;

describe('"What if?" for Experiment 21(ii)', () => {
  it('the usual practical finds the n of the glass', () => {
    expect(usual.dm.toFixed(1)).toBe('38.6');
    expect(usual.n.toFixed(3)).toBe('1.517');
  });

  it('each change does to the deviation what its text says', () => {
    const want: Record<ChangeId, string> = {
      flint: 'higher',
      violet: 'higher',
      water: 'lower',
      narrow: 'lower',
      early: 'higher',
      other: 'same',
    };
    for (const k of CHANGE_IDS) {
      expect(compare(out[k].dm, usual.dm), k).toBe(want[k]);
      const d = Math.abs(out[k].dm - usual.dm);
      if (want[k] === 'same') expect(d, k).toBeLessThan(CLEAR / 2);
      else expect(d, k).toBeGreaterThan(2 * CLEAR);
    }
  });

  it('n belongs to the glass and the light, not to the shape or the side', () => {
    for (const k of ['narrow', 'other'] as const)
      expect(Math.abs(out[k].n - usual.n), k).toBeLessThan(0.001);
    expect(out.flint.n.toFixed(3)).toBe('1.620');
    expect(out.violet.n.toFixed(3)).toBe('1.530');
    expect(out.water.n.toFixed(3)).toBe('1.138');
    expect((1.517 / 1.333).toFixed(3)).toBe('1.138');
    // violet turns about 1° more
    expect(out.violet.dm - usual.dm).toBeCloseTo(1.2, 1);
  });

  it('without the search the light falls at 66° and n is too large', () => {
    expect(placedBench(CHANGES.early).incidence()).toBeCloseTo(66, 6);
    expect(out.early.n - usual.n).toBeGreaterThan(0.03);
  });

  it('turning the table finds the least deviation, on either side', () => {
    for (const k of CHANGE_IDS) {
      const s = CHANGES[k];
      const b = placedBench(s);
      findMinimum(b, s.mirrored);
      const least = minDeviationDeg(s.hidden.A, s.hidden.n);
      expect(Math.abs(Math.abs(outAt(b)) - least), k).toBeLessThan(0.002);
      expect(Math.sign(outAt(b)), k).toBe(s.mirrored ? 1 : -1);
    }
  });

  it('one thing is different each time', () => {
    for (const k of CHANGE_IDS) {
      const c = CHANGES[k];
      const diff = [
        ...(['search', 'mirrored'] as const).filter((x) => c[x] !== NORMAL[x]),
        ...(['A', 'n'] as const).filter((x) => c.hidden[x] !== NORMAL.hidden[x]),
      ];
      expect(diff, k).toHaveLength(1);
    }
  });
});

describe('the rainbow', () => {
  it('its angle grows, stops at 42° and turns back: a least turn of 138°', () => {
    const bow = bowOf();
    expect(Math.round(bow.angle)).toBe(42);
    expect(Math.round(180 - bow.angle)).toBe(138);
    for (let b = 0.1; b < 0.99; b += 0.01)
      expect(dropRay(b).angle, b.toFixed(2)).toBeLessThanOrEqual(bow.angle + 1e-9);
    // violet has the larger n and the smaller bow
    expect(bowOf(1.342).angle).toBeLessThan(bowOf(1.331).angle - 1);
  });

  it('the ray obeys the laws of refraction and reflection', () => {
    const { at, out: dir } = dropRay(0.6);
    for (const p of at) expect(Math.hypot(p.x, p.y)).toBeCloseTo(1, 9);
    expect(at[0].y).toBeCloseTo(0.6, 9);
    // it leaves at the angle at which it came in
    const n = Math.atan2(at[2].y, at[2].x);
    expect(Math.abs(Math.sin(dir - n))).toBeCloseTo(0.6, 9);
    expect(Math.cos(dir - n)).toBeGreaterThan(0);
  });

  it('light can leave a diamond within 24° of the normal, common glass within 41°', () => {
    const critical = (n: number) => Math.round((Math.asin(1 / n) * 180) / Math.PI);
    expect(critical(2.42)).toBe(24);
    expect(critical(1.52)).toBe(41);
  });
});
