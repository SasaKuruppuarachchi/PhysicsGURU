import { describe, expect, it } from 'vitest';
import { MixturesLab } from '../../src/sim/mixturesLab';

function play(lab: MixturesLab, dump: number) {
  lab.transfer(dump);
  for (let i = 0; i < 40; i++) {
    lab.stir();
    lab.advance(5);
  }
  return { state: structuredClone(lab.state), m3: lab.massWithSample };
}

describe('lab snapshot / restore (practice-mode "restart this step")', () => {
  it('restoring and replaying gives identical results, including the splash draw', () => {
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const lab = new MixturesLab({ seed });
      lab.pourWater(lab.waterMassForGap(0.0125));
      lab.setBurner(true);
      lab.advance(900);
      const snap = lab.snapshot();
      const first = play(lab, 0.1); // fast dump: splash is likely
      lab.restore(snap);
      const second = play(lab, 0.1);
      expect(second).toEqual(first);
    }
  });
  it('a snapshot is independent of later changes', () => {
    const lab = new MixturesLab({ seed: 9 });
    const snap = lab.snapshot();
    lab.pourWater(0.1);
    expect(snap.state.waterMass).toBe(0);
    lab.restore(snap);
    expect(lab.state.waterMass).toBe(0);
  });
});
