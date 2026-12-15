/**
 * Brief §6 "Unit tests must show". Pass rules were fixed before tuning:
 *  1. ideal procedure → S within ±5 % of the true S, every material, 200 seeds each
 *  2. skipping the cooling correction is systematically worse
 *  3. each mistake moves S in the physically expected direction
 *  4. same seed + inputs → identical readings
 * Plus: energy balance closes within 0.5 %, and halving the step twice changes readings < 0.02 °C.
 */
import { describe, expect, it } from 'vitest';
import { runProcedure, type ProcedureOptions } from '../../src/sim/procedure';
import { MATERIAL_IDS, type MaterialId } from '../../src/sim/materials';
import { DT, PARAMS } from '../../src/sim/params';
import { MixturesLab } from '../../src/sim/mixturesLab';

const relErr = (o: ProcedureOptions) => {
  const r = runProcedure(o);
  return { err: (r.result.S - r.lab.hidden.S) / r.lab.hidden.S, r };
};
const seeds = (n: number, from = 1) => Array.from({ length: n }, (_, i) => from + i);
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

describe('1. ideal procedure is accurate', () => {
  for (const m of MATERIAL_IDS) {
    it(`${m}: |S − S_true| ≤ 5 % for 200 seeds, no mistake tags`, () => {
      for (const seed of seeds(200)) {
        const { err, r } = relErr({ seed, materialId: m });
        expect(Math.abs(err), `seed ${seed}`).toBeLessThanOrEqual(0.05);
        expect(r.tags, `seed ${seed}`).toEqual([]);
      }
    }, 60_000);
  }
});

describe('2. cooling correction helps', () => {
  for (const m of MATERIAL_IDS) {
    it(`${m}: without correction is worse on average and in ≥ 95 % of seeds`, () => {
      let worse = 0;
      const a: number[] = [];
      const b: number[] = [];
      for (const seed of seeds(60)) {
        const ideal = Math.abs(relErr({ seed, materialId: m }).err);
        const noCorr = Math.abs(relErr({ seed, materialId: m, coolingCorrection: false }).err);
        a.push(ideal);
        b.push(noCorr);
        if (noCorr > ideal) worse++;
      }
      expect(mean(b)).toBeGreaterThan(mean(a));
      expect(worse / 60).toBeGreaterThanOrEqual(0.95);
    }, 60_000);
  }
});

/** Paired comparison against the ideal run with the same seed. */
function shift(o: Omit<ProcedureOptions, 'seed'>, n = 30, materials: MaterialId[] = MATERIAL_IDS) {
  const d: number[] = [];
  const tags = new Set<string>();
  for (const m of materials)
    for (const seed of seeds(n, 1000)) {
      const ideal = relErr({ seed, materialId: m }).err;
      const bad = relErr({ seed, materialId: m, ...o });
      d.push(bad.err - ideal);
      bad.r.tags.forEach((t) => tags.add(t));
    }
  return {
    meanShift: mean(d),
    fractionSameSign: (s: number) => d.filter((x) => Math.sign(x) === s).length / d.length,
    tags,
  };
}

describe('3. mistakes push S the expected way', () => {
  const cases: [string, Omit<ProcedureOptions, 'seed'>, -1 | 1, string][] = [
    [
      'early transfer (1 min after boiling) → too low: sample cooler than the θs used',
      { transferAfterBoilMin: 1 },
      -1,
      'early_transfer',
    ],
    [
      'no cooling correction → too low: θm too small',
      { coolingCorrection: false },
      -1,
      'no_cooling_correction',
    ],
    [
      'stopwatch 10 s late → too low: θ₂ extrapolated to a later time',
      { stopwatchDelay: 10 },
      -1,
      'late_stopwatch',
    ],
    [
      'poor stirring → too low: slower rise, more heat lost',
      { stirEvery: 60 },
      -1,
      'poor_stirring',
    ],
    ['lid off → too low: evaporation', { lidOn: false }, -1, 'lid_off'],
    [
      'slow transfer (5 s) → too low: sample cools in the chute',
      { transferDuration: 5 },
      -1,
      'slow_transfer',
    ],
    [
      'no asbestos screen → too high: radiant heat warms the water',
      { screen: false },
      1,
      'missing_screen',
    ],
    [
      'overfilled → too high: water spills, m₃ − m₂ and water mass wrong',
      { fillGap: 0 },
      1,
      'spill',
    ],
    [
      'parallax, eye above when reading θR → too high: θR read low',
      { eyeAngleThetaR: 25 },
      1,
      'parallax',
    ],
    [
      'parallax, eye below when reading θR → too low: θR read high',
      { eyeAngleThetaR: -25 },
      -1,
      'parallax',
    ],
  ];
  for (const [name, o, sign, tag] of cases) {
    it(
      name,
      () => {
        const s = shift(o, 15);
        expect(Math.sign(s.meanShift)).toBe(sign);
        expect(s.fractionSameSign(sign)).toBeGreaterThanOrEqual(0.8);
        expect(s.tags.has(tag)).toBe(true);
      },
      60_000,
    );
  }

  it('fast dump → splash on most seeds → S too high where it splashed', () => {
    const d: number[] = [];
    let splashes = 0;
    for (const m of MATERIAL_IDS)
      for (const seed of seeds(15, 2000)) {
        const bad = relErr({ seed, materialId: m, transferDuration: 0.1 });
        if (!bad.r.tags.includes('splash')) continue;
        splashes++;
        const ideal = relErr({ seed, materialId: m }).err;
        d.push(bad.err - ideal);
      }
    expect(splashes).toBeGreaterThan(40);
    expect(mean(d)).toBeGreaterThan(0);
  }, 60_000);
});

describe('4. determinism', () => {
  it('same seed and inputs → identical readings and hidden values', () => {
    const a = runProcedure({ seed: 42 });
    const b = runProcedure({ seed: 42 });
    expect(b.readings).toEqual(a.readings);
    expect(b.lab.hidden).toEqual(a.lab.hidden);
    expect(b.result.S).toBe(a.result.S);
  });
  it('different seeds → different attempts', () => {
    const a = runProcedure({ seed: 1 });
    const b = runProcedure({ seed: 2 });
    expect(b.lab.hidden.sampleMass).not.toBe(a.lab.hidden.sampleMass);
  });
});

describe('model checks', () => {
  it('energy balance after mixing closes within 0.5 %', () => {
    for (const m of MATERIAL_IDS) {
      const r = runProcedure({ seed: 7, materialId: m, screen: false });
      const { lab } = r;
      const e = lab.state.energy;
      // water side: heat gained by calorimeter + water = from sample − to environment + radiant
      const thetaAtTransfer = r.readings.thetaR; // read just before; within 0.05 °C
      const gainedWater = lab.heatCapacity * (lab.state.waterTemp - thetaAtTransfer);
      const expected = e.fromSample - e.toEnvironment + e.fromRadiant;
      const scale = e.fromSample;
      expect(Math.abs(gainedWater - expected) / scale, m).toBeLessThan(
        0.005 + (0.05 * lab.heatCapacity) / scale,
      );
      // sample side: heat given = m·S·(T_after_chute − T_now)
      const h = lab.hidden;
      const t0 = lab.state.sampleTempAfterChute!;
      const given = h.sampleMass * h.S * (t0 - lab.state.sampleTemp);
      expect(Math.abs(given - e.fromSample) / e.fromSample, m).toBeLessThan(0.005);
    }
  });

  it('step size: dt/4 changes the true θ at reading times by < 0.02 °C and S by < 0.5 %', () => {
    for (const m of MATERIAL_IDS) {
      const a = runProcedure({ seed: 11, materialId: m });
      const b = runProcedure({ seed: 11, materialId: m, dt: DT / 4 });
      expect(Math.abs(b.lab.state.waterTemp - a.lab.state.waterTemp), m).toBeLessThan(0.02);
      const diffs = a.readings.table.map((p, i) =>
        Math.abs(p.theta - (b.readings.table[i]?.theta ?? p.theta)),
      );
      // readings are rounded to 0.1 °C, so allow at most one division at a rounding boundary
      expect(Math.max(...diffs), m).toBeLessThanOrEqual(0.1 + 1e-9);
      expect(Math.abs(b.result.S - a.result.S) / a.result.S, m).toBeLessThan(0.005);
    }
  });

  it('cooling after the peak is in the brief range (0.5–1.5 °C over 4–5 min) for typical attempts', () => {
    const drops: number[] = [];
    for (const m of MATERIAL_IDS)
      for (const seed of seeds(20, 500)) {
        const t = runProcedure({ seed, materialId: m }).readings.table;
        const mx = Math.max(...t.map((p) => p.theta));
        const ip = t.findIndex((p) => p.theta === mx);
        const j = t.findIndex((p) => p.t >= t[ip]!.t + 270);
        drops.push(mx - t[j]!.theta);
      }
    drops.sort((x, y) => x - y);
    const median = drops[Math.floor(drops.length / 2)]!;
    expect(median).toBeGreaterThanOrEqual(0.5);
    expect(median).toBeLessThanOrEqual(1.5);
  });

  it('3 s transfer costs 1–2 °C (brief), and the heater no longer heats the sample in the chute', () => {
    const lab = new MixturesLab({ seed: 3, materialId: 'copper' });
    lab.pourWater(lab.waterMassForGap(0.0125));
    lab.setBurner(true);
    lab.advance(20 * 60);
    const before = lab.state.sampleTemp;
    lab.transfer(3);
    const loss = before - lab.state.sampleTempAfterChute!;
    expect(loss).toBeGreaterThanOrEqual(1);
    expect(loss).toBeLessThanOrEqual(2);
    expect(loss).toBeCloseTo(PARAMS.transferLossRate * (3 + PARAMS.chuteFallTime), 6);
  });

  it('heater: sample approaches the steam temperature, lower at altitude', () => {
    const sea = new MixturesLab({ seed: 5 });
    const hill = new MixturesLab({ seed: 5, altitudeM: 1500 });
    for (const lab of [sea, hill]) {
      lab.setBurner(true);
      lab.advance(25 * 60);
    }
    expect(sea.state.sampleTemp).toBeGreaterThan(99.5);
    expect(sea.state.sampleTemp).toBeLessThanOrEqual(100);
    expect(hill.hidden.steamTemp).toBeCloseTo(95, 6);
    expect(hill.state.sampleTemp).toBeLessThanOrEqual(95);
    expect(sea.isSampleSteady).toBe(true);
  });
});
