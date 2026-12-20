/**
 * Sheet 25's model (src/sim/gasLab.ts). Pass rules, written before the first run:
 *  1. the ideal procedure over 20 seeds: γV within 3 % of 1/273.15 (mean 2 %), no mistakes;
 *  2. hand checks: at the room with C at P, h is the sealed excess; the pressure law
 *     p ∝ T holds to the dead space's share (≤ 1.5 %); the mercury's volume is conserved;
 *  3. the bath's energy balance closes within 0.5 %; dt vs dt/4 moves γV by < 0.3 %;
 *     same seed, same run; snapshot/restore continues identically;
 *  4. the mistakes show: no reset to P, a rushed reading, the limb left up while cooling.
 */
import { describe, expect, it } from 'vitest';
import { GasLab } from '../../src/sim/gasLab';
import { GAS_PARAMS as P, IDEAL_GAMMA } from '../../src/sim/gasParams';
import { computeGamma } from '../../src/sim/gasCalc';
import { heatTo, readAt, runIdeal, wait } from '../../src/sim/gasProcedure';

const errOf = (lab: GasLab, o = {}) => {
  const cols = runIdeal(lab, o);
  const r = computeGamma(cols, lab.hidden.atmosphere)!;
  return { r, cols, err: r.gamma / IDEAL_GAMMA - 1 };
};

describe('gas: ideal procedure', () => {
  it('20 seeds: γV within 3 % (mean 2 %), no mistakes', () => {
    let worst = 0;
    let sum = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const lab = new GasLab({ seed });
      const { err, cols } = errOf(lab);
      expect(
        cols.every((c) => c.down),
        `seed ${seed}`,
      ).toBe(true);
      expect(lab.mistakes(), `seed ${seed}`).toEqual([]);
      worst = Math.max(worst, Math.abs(err));
      sum += Math.abs(err);
    }
    expect(worst).toBeLessThan(0.03);
    expect(sum / 20).toBeLessThan(0.02);
  }, 120_000);
});

describe('gas: hand checks', () => {
  it('at the room with C at P, h is the sealed excess', () => {
    const lab = new GasLab({ seed: 3 });
    expect(Math.abs(lab.offMark())).toBeLessThan(0.01);
    expect(lab.levelDifference()).toBeCloseTo(lab.hidden.sealedAboveMm, 2);
  });
  it('p ∝ T to the dead space, and the mercury volume is conserved', () => {
    const lab = new GasLab({ seed: 4 });
    const h = lab.hidden;
    heatTo(lab, 70);
    wait(lab, 300);
    lab.setLimb(lab.limbForMark());
    expect(Math.abs(lab.offMark())).toBeLessThan(0.05);
    const p = h.atmosphere + lab.levelDifference();
    const ideal = (h.atmosphere + h.sealedAboveMm) * ((lab.gasTemp + 273.15) / (h.room + 273.15));
    expect(Math.abs(p / ideal - 1)).toBeLessThan(0.015);
    expect(p).toBeLessThan(ideal); // the dead space stays cool
    const vol = (H: number) => {
      lab.setLimb(H);
      const l = lab.levels();
      return P.closedCm2 * l.c + P.openCm2 * (l.m - H);
    };
    const H0 = lab.state.limb;
    expect(vol(H0 + 40)).toBeCloseTo(vol(H0 - 40), 6);
  });
});

describe('gas: energy, resolution, determinism', () => {
  it('the bath energy balance closes within 0.5 %', () => {
    const lab = new GasLab({ seed: 5 });
    const t0 = lab.bath.water;
    heatTo(lab, 60);
    wait(lab, 120);
    const b = lab.bath;
    const stored = P.bathJPerK * (b.water - t0);
    expect(Math.abs((b.heatIn - b.heatLost) / stored - 1)).toBeLessThan(0.005);
  });
  it('dt/4 moves γV by less than 0.3 %; same seed, same run; restore continues', () => {
    const a = errOf(new GasLab({ seed: 7 })).r.gamma;
    const fine = errOf(new GasLab({ seed: 7, dt: 0.0125 })).r.gamma;
    expect(Math.abs(fine / a - 1)).toBeLessThan(0.003);
    expect(errOf(new GasLab({ seed: 7 })).r.gamma).toBe(a);
    const lab = new GasLab({ seed: 8 });
    heatTo(lab, 45);
    const snap = lab.snapshot();
    wait(lab, 60);
    const after = JSON.stringify([lab.bath, lab.levels()]);
    const other = new GasLab({ seed: 99 });
    other.restore(snap);
    wait(other, 60);
    expect(JSON.stringify([other.bath, other.levels()])).toBe(after);
  }, 120_000);
});

describe('gas: mistakes show', () => {
  it('not setting C back to P spoils γV and is tagged at the reading', () => {
    const lab = new GasLab({ seed: 9 });
    heatTo(lab, 60);
    wait(lab, 180);
    expect(lab.readingTags()).toContain('off_mark');
    const { err } = errOf(new GasLab({ seed: 9 }), { noReset: true });
    expect(Math.abs(err)).toBeGreaterThan(0.1);
  }, 60_000);
  it('a rushed reading finds the gas behind; rising and falling readings split', () => {
    const lab = new GasLab({ seed: 10 });
    heatTo(lab, 50);
    readAt(lab);
    expect(lab.readingTags()).toContain('gas_lagging');
    const { cols } = errOf(new GasLab({ seed: 10 }), { holdS: 0 });
    const split = cols.map((c) => c.down!.h - c.up.h);
    expect(Math.max(...split)).toBeGreaterThan(5);
  }, 60_000);
  it('the limb left up while cooling sends mercury into the capillary', () => {
    const lab = new GasLab({ seed: 11 });
    heatTo(lab, 80);
    wait(lab, 180);
    lab.setLimb(lab.limbForMark());
    lab.setFlame('off');
    for (let i = 0; i < 4000 && lab.bath.thermo > 50; i++) wait(lab, 1);
    expect(lab.offMark()).toBeGreaterThan(P.capillaryAboveMm);
    expect(lab.mistakes()).toContain('mercury_in_capillary');
  }, 60_000);
});
