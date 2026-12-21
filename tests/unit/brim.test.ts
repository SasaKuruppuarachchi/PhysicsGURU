import { describe, expect, it } from 'vitest';
import { MixturesLab } from '../../src/sim/mixturesLab';
import { IceLab } from '../../src/sim/iceLab';
import { DewLab } from '../../src/sim/dewLab';

describe('water poured without stopping ends at the brim (D71)', () => {
  it('26: no gap left, never below zero', () => {
    const lab = new MixturesLab({ seed: 3 });
    for (let i = 0; i < 400; i++) lab.pourWater(0.005);
    expect(lab.gapBelowRim(false)).toBeCloseTo(0, 6);
  });
  it('28 and 30: full, never fuller', () => {
    for (const lab of [new IceLab({ seed: 3 }), new DewLab({ seed: 3 })]) {
      for (let i = 0; i < 400; i++) lab.pourWater(0.005);
      expect(lab.fillShare()).toBeCloseTo(1, 6);
    }
  });
});
