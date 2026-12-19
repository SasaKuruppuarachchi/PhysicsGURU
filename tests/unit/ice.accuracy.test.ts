/**
 * Latent heat of fusion of ice (sheet 28). Pass rules, fixed before the runs were checked:
 *  1. ideal procedure → every trial's L within ±5 % of 3.34 × 10⁵ J/kg, 100 seeds, no tags
 *  2. four ideal trials → mean within ±3 %, mean deviation below 2.5 % of L
 *  3. each mistake moves L the physically expected way (paired, ≥ 80 % of 30 seeds) and is tagged
 *  4. same seed + inputs → identical readings; a snapshot restores a run exactly
 *  5. energy closes within 0.5 % of the heat taken by the ice
 *  6. a quarter of the step changes the temperatures by < 0.02 °C
 * Plus hand checks of the sheet's equation, the dew point and the mean deviation.
 */
import { describe, expect, it } from 'vitest';
import { IceLab } from '../../src/sim/iceLab';
import { ICE_PARAMS } from '../../src/sim/iceParams';
import { runIceProcedure, type IceProcedureOptions } from '../../src/sim/iceProcedure';
import { computeL, errorSheetL } from '../../src/sim/iceCalc';
import { dewPoint } from '../../src/sim/environment';
import { meanDeviation } from '../../src/sim/trials';
import { S_WATER } from '../../src/sim/materials';
import type { MistakeTag } from '../../src/sim/mistakes';

const L0 = ICE_PARAMS.latentHeat;
const seeds = (n: number, from = 1) => Array.from({ length: n }, (_, i) => from + i);
const rel = (o: IceProcedureOptions) => {
  const r = runIceProcedure(o);
  return { err: r.meanL / L0 - 1, r };
};

describe('ice: hand checks', () => {
  it("the sheet's equation", () => {
    const s = computeL({ m1: 60, m2: 210, m3: 225, theta1: 34, theta2: 24 }, { Sw: 4200, Sc: 385 });
    expect(s.waterMass).toBe(150);
    expect(s.iceMass).toBe(15);
    expect(s.heatLost).toBeCloseTo(6531, 6);
    expect(s.L).toBeCloseTo((6531 - 0.015 * 4200 * 24) / 0.015, 6); // 334 600
  });

  it("the sheet's error formula", () => {
    const r = { m1: 60, m2: 210, m3: 225, theta1: 34, theta2: 24 };
    const e = errorSheetL(r, 3.346e5);
    const expected = 0.01 / 60 + 0.4 / 10 + 0.02 / 150 + 0.04 / 15 + 0.1 / 24;
    expect(e.relative).toBeCloseTo(expected, 12);
    expect(e.dL).toBeCloseTo(expected * 3.346e5, 6);
  });

  it('dew point (Magnus) and mean deviation', () => {
    expect(dewPoint(29, 0.65)).toBeCloseTo(21.75, 1);
    expect(dewPoint(25, 1)).toBeCloseTo(25, 6);
    const m = meanDeviation([1, 2, 3, 6])!;
    expect(m.mean).toBe(3);
    expect(m.deviations).toEqual([2, 1, 0, 3]);
    expect(m.meanDeviation).toBe(1.5);
    expect(meanDeviation([])).toBeNull();
  });
});

describe('ice: 1–2. the ideal procedure is accurate', () => {
  it('every trial within ±5 %, 100 seeds, no mistake tags', () => {
    for (const seed of seeds(100)) {
      const { r } = rel({ seed });
      const t = r.trials[0]!;
      expect(Math.abs(t.steps.L / L0 - 1), `seed ${seed}`).toBeLessThanOrEqual(0.05);
      expect(r.tags, `seed ${seed}`).toEqual([]);
      expect(t.pieces, `seed ${seed}`).toBeGreaterThanOrEqual(4);
    }
  }, 60_000);

  it('four trials: mean within ±3 %, mean deviation < 2.5 %', () => {
    for (const seed of seeds(20, 500)) {
      const { err, r } = rel({ seed, trials: 4 });
      expect(Math.abs(err), `seed ${seed}`).toBeLessThanOrEqual(0.03);
      expect(r.dL / r.meanL, `seed ${seed}`).toBeLessThan(0.025);
      expect(r.trials).toHaveLength(4);
    }
  }, 60_000);
});

/** Paired comparison against the ideal run with the same seed. */
function shift(o: Omit<IceProcedureOptions, 'seed'>, n = 30) {
  const d: number[] = [];
  const tags = new Set<MistakeTag>();
  for (const seed of seeds(n, 1000)) {
    const ideal = rel({ seed }).err;
    const bad = rel({ seed, ...o });
    d.push(bad.err - ideal);
    for (const t of bad.r.tags) tags.add(t);
  }
  const share = (sign: 1 | -1) => d.filter((x) => Math.sign(x) === sign).length / d.length;
  return { share, tags };
}

describe('ice: 3. mistakes move L the expected way', () => {
  const cases: [string, Omit<IceProcedureOptions, 'seed'>, 1 | -1, MistakeTag][] = [
    // water on the ice is weighed as melted ice but took no latent heat
    ['unblotted ice → L low', { blot: false }, -1, 'wet_ice'],
    // water thrown out lowers m₃
    ['dropped from high → L high', { releaseHeight: 0.06 }, 1, 'splash'],
    // pieces float and melt slowly: heat from the air and more time below room
    ['no stirring → L low', { stirEvery: null }, -1, 'floating_ice'],
    // the whole run below room temperature: the room's heat is not cancelled
    ['start at room temperature → L low', { startAbove: 0 }, -1, 'unbalanced_range'],
    // evaporation between m₂ and m₃ lowers m₃
    ['no lid → L high', { lidOn: false }, 1, 'lid_off'],
    // θ₂ too high: the fall θ₁ − θ₂ looks smaller
    ['θ₂ read while ice is left → L low', { theta2At: 'early' }, -1, 'theta2_early'],
    ['θ₂ read minutes later → L low', { theta2At: 'late' }, -1, 'theta2_late'],
    // more heat from the bench
    ['on the bench, no supports → L low', { supports: false }, -1, 'missing_supports'],
  ];
  for (const [name, o, sign, tag] of cases)
    it(
      name,
      () => {
        const s = shift(o);
        expect(s.share(sign)).toBeGreaterThanOrEqual(0.8);
        expect([...s.tags]).toContain(tag);
      },
      60_000,
    );

  it('adding pieces before the last has melted is tagged', () => {
    expect(rel({ seed: 3, waitForMelt: false }).r.tags).toContain('ice_too_fast');
  });

  it('dew forms below the dew point (adding heat and mass) and dries above it', () => {
    const lab = new IceLab({ seed: 9 });
    lab.pourWater(lab.waterMassForShare(2 / 3));
    lab.state.waterTemp = lab.hidden.dewPoint - 3;
    lab.addPiece({ blotted: true, releaseHeight: 0 }); // starts the energy log
    lab.state.pieces = [];
    const m = lab.massTotal;
    lab.advance(60);
    expect(lab.state.dewMass).toBeGreaterThan(0.00005);
    expect(lab.wallWet).toBe(true);
    expect(lab.massTotal).toBeGreaterThan(m);
    expect(lab.state.log.energy.fromDew).toBeGreaterThan(0);
    lab.state.waterTemp = lab.hidden.dewPoint + 6;
    lab.advance(600);
    expect(lab.state.dewMass).toBe(0);
    expect(lab.wallWet).toBe(false);
  });
});

describe('ice: 4. deterministic', () => {
  it('same seed and inputs → identical readings', () => {
    const a = runIceProcedure({ seed: 42, trials: 2, releaseHeight: 0.04 });
    const b = runIceProcedure({ seed: 42, trials: 2, releaseHeight: 0.04 });
    expect(a.trials.map((t) => t.readings)).toEqual(b.trials.map((t) => t.readings));
  });

  it('a snapshot restores the run, splashes included', () => {
    const lab = new IceLab({ seed: 5 });
    lab.pourWater(lab.waterMassForShare(2 / 3));
    lab.advance(30);
    const snap = lab.snapshot();
    const go = () => {
      for (let i = 0; i < 6; i++) {
        lab.addPiece({ blotted: i % 2 === 0, releaseHeight: 0.05 });
        lab.stir();
        lab.advance(20);
      }
      return { θ: lab.state.waterTemp, m: lab.massTotal, log: structuredClone(lab.state.log) };
    };
    const first = go();
    lab.restore(snap);
    expect(go()).toEqual(first);
  });
});

/** A fixed script (no decisions that depend on the step): 6 pieces, stirred, 400 s. */
function scripted(dt: number) {
  const lab = new IceLab({ seed: 11, dt });
  lab.pourWater(lab.waterMassForShare(2 / 3));
  lab.state.waterTemp = lab.hidden.roomTemp + 5;
  const e0 = lab.heatCapacity * lab.state.waterTemp;
  let iceIn = 0;
  for (let k = 0; k < 400; k++) {
    if (k % 50 === 0 && k < 300) iceIn += lab.addPiece({ blotted: true, releaseHeight: 0 }).mass;
    if (k % 2 === 0) lab.stir();
    lab.advance(1);
  }
  return { lab, e0, iceIn };
}

describe('ice: 5–6. energy and step size', () => {
  it('energy closes within 0.5 % of the heat taken by the ice', () => {
    const { lab, e0, iceIn } = scripted(0.05);
    const e = lab.state.log.energy;
    expect(lab.state.pieces).toHaveLength(0);
    // ice side: all of it melted, from the water and (floating) from the air
    expect(e.toIce + e.airToIce).toBeCloseTo(iceIn * L0, 1); // pieces under 1 µg count as melted
    // water side: C·θ fell by the heat to the ice, less what came in from the room and the dew
    const e1 = lab.heatCapacity * lab.state.waterTemp;
    const evapSensible = lab.state.log.evaporatedMass * S_WATER * lab.state.waterTemp;
    const residual = e1 - e0 - (-e.toIce + e.fromRoom + e.fromDew - e.toEvap - evapSensible);
    expect(Math.abs(residual)).toBeLessThan(0.005 * e.toIce);
  });

  it('a quarter of the step changes θ by < 0.02 °C', () => {
    const a = scripted(0.05).lab;
    const b = scripted(0.0125).lab;
    expect(Math.abs(a.state.waterTemp - b.state.waterTemp)).toBeLessThan(0.02);
    expect(Math.abs(a.state.log.minTemp! - b.state.log.minTemp!)).toBeLessThan(0.02);
    expect(Math.abs(a.massTotal - b.massTotal)).toBeLessThan(1e-5);
  });
});
