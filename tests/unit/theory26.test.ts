import { describe, expect, it } from 'vitest';
import { P, temps, T_END } from '../../src/experiments/exp26/theory/story';
import theory from '../../src/experiments/exp26/theory';
import si from '../../src/experiments/exp26/locales/si.json';

const et = (k: string) => {
  const e = (si as Record<string, { text: string }>)[k];
  if (!e) throw new Error(`no string ${k}`);
  return e.text;
};

// what every intro keeps is in theory.test.ts
describe('theory intro of sheet 26 (D72)', () => {
  it('heat lost by the sample = heat gained by water and calorimeter, at every moment', () => {
    for (let t = 4.5; t <= 9; t += 0.25) {
      const x = temps(t);
      const lost = P.m * P.c * (P.Ts - x.sample);
      const gained = (P.mw * P.cw + P.mc * P.cc) * (x.water - P.Tr);
      expect(gained).toBeCloseTo(lost, 6);
      expect(x.sample).toBeGreaterThanOrEqual(x.water - 1e-9);
    }
    expect(Math.round(T_END)).toBe(35);
    expect(theory.guess!(et).choices.find((c) => c.right)!.label).toBe('35 °C');
  });
});
