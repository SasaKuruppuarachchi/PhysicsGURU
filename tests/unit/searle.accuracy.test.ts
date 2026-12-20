import { describe, expect, it } from 'vitest';
import { SearleLab } from '../../src/sim/searleLab';
import { SEARLE_PARAMS as P } from '../../src/sim/searleParams';
import { runSearleProcedure, waitSearleSteady } from '../../src/sim/searleProcedure';
import { computeSearleK, errorSheetSearleK } from '../../src/sim/searleCalc';
import { S_WATER } from '../../src/sim/materials';

// Pass rules, set before the first run:
// - a careful run: k from the true values at each reading within 3 % of the hidden k (the
//   lagging makes it a little low), and the mean of the read values within 6 % for 8 seeds;
// - in the steady state the heat in from the chamber equals the water's and the lagging's
//   within 0.5 %; halving dx and quartering dt moves the steady k by under 0.5 %;
// - each mistake moves k (or is tagged) the way the sheet's notes say.
const steadyLab = (seed: number, nodes?: number, dt?: number) => {
  const lab = new SearleLab({ seed, nodes, dt });
  lab.setFlame('gentle');
  lab.setWater(true);
  waitSearleSteady(lab);
  lab.advance(1800); // well past "steady to 0.1 °C a minute", for the balance and the hand check
  return lab;
};

describe('Searle rod model', () => {
  it('a careful run gives k close to the hidden value for 8 seeds', () => {
    for (let seed = 1; seed <= 8; seed++) {
      const r = runSearleProcedure({ seed });
      const k = r.lab.hidden.conductivity;
      expect(r.tags, `seed ${seed}`).toEqual([]);
      for (const t of r.trials) {
        expect(Math.abs(t.trueK - k) / k, `seed ${seed}`).toBeLessThan(0.03);
        expect(t.trueK, `seed ${seed}: lagging makes it low`).toBeLessThan(k);
        // the sheet's ranges: a measurable gradient, a few kelvin in the water
        expect(t.readings.theta1 - t.readings.theta2).toBeGreaterThan(7);
        expect(t.readings.theta3 - t.readings.theta4).toBeGreaterThan(3);
      }
      expect(Math.abs(r.meanK - k) / k, `seed ${seed}`).toBeLessThan(0.06);
      expect(r.dK).toBeGreaterThan(0);
    }
  }, 120_000);

  it('steady state: heat in = heat to the water + lagging (energy balance)', () => {
    const lab = steadyLab(3);
    const e0 = { ...lab.state.log.energy };
    lab.advance(300);
    const e = lab.state.log.energy;
    const inn = e.fromChamber - e0.fromChamber;
    const out = e.toWater - e0.toWater + (e.toLagging - e0.toLagging);
    expect(Math.abs(inn - out) / inn).toBeLessThan(0.005);
    // and what the water carries is ṁ·S_w·(T₃ − T₄)
    const T = lab.trueTemps();
    const pw = lab.state.flow * S_WATER * (T.t3 - T.t4);
    expect(Math.abs(pw * 300 - (e.toWater - e0.toWater)) / (pw * 300)).toBeLessThan(0.005);
  }, 60_000);

  it('hand check: the series resistances give the steady flow of heat', () => {
    const lab = steadyLab(2);
    const h = lab.hidden;
    const A = lab.area;
    const T = lab.trueTemps();
    // rod from the chamber face to the coil's middle, then the coil and the water
    const rRod = (P.length - P.coilLength / 2) / (h.conductivity * A);
    const g = P.coilConductance;
    const rCoil = 1 / g + 1 / (2 * lab.state.flow * S_WATER);
    const estimate = (100 - lab.state.tapTemp) / (rRod + rCoil + 1 / P.chamberToRod);
    const actual = lab.state.flow * S_WATER * (T.t3 - T.t4);
    expect(Math.abs(estimate - actual) / actual).toBeLessThan(0.08);
  }, 60_000);

  it('converges: finer dx and dt move the steady k by under 0.5 %', () => {
    const a = steadyLab(5).trueK();
    const b = steadyLab(5, 81, 0.0125).trueK();
    expect(Math.abs(a - b) / b).toBeLessThan(0.005);
  }, 240_000);

  it('the chamber holds 100 °C and vents only when the flame is enough', () => {
    const lab = steadyLab(1);
    expect(lab.state.chamberT).toBe(100);
    expect(lab.venting).toBe(true);
    lab.setFlame('low');
    lab.advance(1800);
    expect(lab.venting).toBe(false);
    expect(lab.state.chamberT).toBeLessThan(99);
  }, 60_000);

  it('mistakes go the way the sheet says', () => {
    for (const seed of [1, 2, 3]) {
      const k = new SearleLab({ seed }).hidden.conductivity;
      // no mercury: T₁ and T₂ read the gap's air, θ₁ − θ₂ too small → k high
      const dry = runSearleProcedure({ seed, mercury: false });
      expect(dry.tags).toContain('no_mercury');
      expect(dry.meanK).toBeGreaterThan(k * 1.04);
      // read a minute after the steam came through: not steady
      const early = runSearleProcedure({ seed, waitSteady: false, trials: 2 });
      expect(early.tags).toContain('not_steady');
      // the tank's supply off while collecting: the level and the flow fall
      const fall = runSearleProcedure({ seed, supply: false, trials: 1 });
      expect(fall.tags).toContain('level_falling');
      // d by the metre rule: tagged (Δd is 20 × larger)
      expect(runSearleProcedure({ seed, dByRule: true, trials: 1 }).tags).toContain('d_metre_rule');
      // too high a head: tagged
      expect(runSearleProcedure({ seed, heads: [0.05], trials: 1 }).tags).toContain(
        'head_out_of_range',
      );
    }
  }, 240_000);

  it('the sheet formula and the calculation agree with a hand computation', () => {
    const r = { m1: 100, m2: 340, t: 120, theta1: 95, theta2: 85, theta3: 32.5, theta4: 27.5 };
    const s = computeSearleK(r, 36, 100, 4200);
    // (240 g / 120 s) · 4200 · 5 · 0.1 / (π·0.018² · 10)
    const hand = (0.002 * 4200 * 5 * 0.1) / (Math.PI * 0.018 ** 2 * 10);
    expect(s.k).toBeCloseTo(hand, 6);
    const e = errorSheetSearleK(r, 36, 100, s.k);
    const rel = (2 * 0.01) / 240 + 0.25 / 120 + 1 / 5 + 1 / 10 + 1 / 100 + 0.1 / 36;
    expect(e.relative).toBeCloseTo(rel, 9);
  });

  it('is deterministic: the same seed gives the same run', () => {
    const a = runSearleProcedure({ seed: 9, trials: 2 });
    const b = runSearleProcedure({ seed: 9, trials: 2 });
    expect(JSON.stringify(a.trials)).toBe(JSON.stringify(b.trials));
    expect(a.lab.state.rod).toEqual(b.lab.state.rod);
  }, 60_000);
});
