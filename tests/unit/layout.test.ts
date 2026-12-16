import { describe, expect, it } from 'vitest';
import { LAYOUT } from '../../src/experiments/exp26/scene/layout';
import { CAL } from '../../src/apparatus/Calorimeter';

describe('exp26 layout', () => {
  it('pours water into the calorimeter, not beside it', () => {
    const lip = LAYOUT.beakerPour.clone().sub(LAYOUT.calorimeterStand);
    const STREAM_R = 0.0022;
    expect(Math.hypot(lip.x, lip.z) + STREAM_R).toBeLessThan(CAL.innerRadius);
    // clear of the thermometer and the stirrer rod
    expect(Math.hypot(lip.x - CAL.thermoX, lip.z - 0.004)).toBeGreaterThan(0.008);
    expect(Math.hypot(lip.x - CAL.stirrerX, lip.z)).toBeGreaterThan(0.008);
    expect(lip.y).toBeGreaterThan(0.075); // above the rim
  });
});
