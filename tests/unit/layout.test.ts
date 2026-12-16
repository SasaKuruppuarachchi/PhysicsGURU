import { describe, expect, it } from 'vitest';
import { CHUTE_OUTLET_WORLD, LAYOUT } from '../../src/experiments/exp26/scene/layout';
import { HEATER } from '../../src/apparatus/Heater';
import { CAL } from '../../src/apparatus/Calorimeter';

describe('exp26 layout', () => {
  it('pours water into the calorimeter, not beside it', () => {
    const lip = LAYOUT.beakerPour.clone().sub(LAYOUT.calorimeterStand);
    const STREAM_R = 0.0022;
    expect(Math.hypot(lip.x, lip.z) + STREAM_R).toBeLessThan(CAL.innerRadius);
    // clear of the thermometer and the stirrer rod
    expect(Math.hypot(lip.x - CAL.thermoX, lip.z - 0.004)).toBeGreaterThan(0.008);
    expect(Math.hypot(lip.x - CAL.stirrerX, lip.z - CAL.stirrerZ)).toBeGreaterThan(0.008);
    expect(lip.y).toBeGreaterThan(0.075); // above the rim
  });

  it('the stirrer rod clears the heater chute', () => {
    // closest approach of the vertical rod to the chute axis (a capsule of the tube radius)
    const rodX = LAYOUT.calorimeterStand.x + CAL.stirrerX;
    const rodZ = LAYOUT.calorimeterStand.z + CAL.stirrerZ;
    const start = LAYOUT.heater.clone().add(HEATER.chuteStart);
    let min = Infinity;
    for (let i = 0; i <= 200; i++) {
      const p = start.clone().lerp(CHUTE_OUTLET_WORLD, i / 200);
      min = Math.min(min, Math.hypot(p.x - rodX, p.z - rodZ));
    }
    const CHUTE_R = 0.012;
    const ROD_R = 0.0014;
    expect(min - CHUTE_R - ROD_R).toBeGreaterThan(0.003);
  });
});
