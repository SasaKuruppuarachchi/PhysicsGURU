/**
 * Sheet 29 (latent heat of vaporisation): the ideal procedure gives L, each mistake pushes it the
 * physically expected way, the model keeps its energy and converges with the step, and the
 * shared steam generator behaves as the sheets describe.
 */
import { describe, expect, test } from 'vitest';
import { runSteamProcedure, runSteam, waitSteady, coolTo } from '../../src/sim/steamProcedure';
import { SteamLab } from '../../src/sim/steamLab';
import { STEAM_PARAMS } from '../../src/sim/steamParams';
import { computeSteamL, errorSheetSteamL } from '../../src/sim/steamCalc';
import {
  freshGenerator,
  isBoilingOver,
  isSteady,
  stepGenerator,
} from '../../src/sim/steamGenerator';
import { S_WATER } from '../../src/sim/materials';

const L_TRUE = STEAM_PARAMS.latentHeat;
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];

describe('steam generator', () => {
  test('boils in a few minutes on the gentle flame, then the tube warms through', () => {
    const g = freshGenerator(29);
    g.flame = 'gentle';
    let t = 0;
    while (g.temp < 100 && t < 1200) {
      stepGenerator(g, 0.05, 29);
      t += 0.05;
    }
    expect(t).toBeGreaterThan(120);
    expect(t).toBeLessThan(300);
    expect(isSteady(g)).toBe(false);
    let t2 = 0;
    while (!isSteady(g) && t2 < 600) {
      stepGenerator(g, 0.05, 29);
      t2 += 0.05;
    }
    expect(t2).toBeGreaterThan(20);
    expect(t2).toBeLessThan(120);
    expect(isBoilingOver(g)).toBe(false);
  });

  test('a strong flame drives water over the pressure tube; a gentle one never does', () => {
    for (const [flame, over] of [
      ['high', true],
      ['gentle', false],
      ['low', false],
    ] as const) {
      const g = freshGenerator(29);
      g.flame = flame;
      for (let i = 0; i < 20 * 600; i++) stepGenerator(g, 0.05, 29);
      expect(g.log.boilOverS > 0).toBe(over);
    }
  });
});

describe('sheet 29 accuracy', () => {
  test('the ideal procedure gives L within 3 % and no mistakes', () => {
    for (const seed of SEEDS) {
      const r = runSteamProcedure({ seed, trials: 4 });
      expect(r.tags).toEqual([]);
      expect(Math.abs(r.meanL / L_TRUE - 1)).toBeLessThan(0.03);
      for (const t of r.trials) {
        // the sheet's 1 g – 2 g of steam and the 5 °C below, 5 °C above
        expect(t.steam).toBeGreaterThan(1);
        expect(t.steam).toBeLessThan(2);
        expect(t.room - t.readings.theta1).toBeGreaterThan(3.5);
        expect(t.readings.theta2 - t.room).toBeGreaterThan(3.5);
      }
    }
  });

  test('the calculation matches the sheet (hand check)', () => {
    const s = computeSteamL(
      { m1: 50, m2: 150, m3: 151.6, theta1: 24, theta2: 34 },
      { Sw: 4200, Sc: 385, steam: 100 },
    );
    // [0.05·385 + 0.1·4200]·10 = 4392.5 J; 0.0016·4200·66 = 443.52 J
    expect(s.heatGained).toBeCloseTo(4392.5, 6);
    expect(s.heatWater).toBeCloseTo(443.52, 6);
    expect(s.L).toBeCloseTo((4392.5 - 443.52) / 0.0016, 3);
    const e = errorSheetSteamL({ m1: 50, m2: 150, m3: 151.6, theta1: 24, theta2: 34 }, s.L);
    expect(e.relative).toBeCloseTo(0.01 / 50 + 0.2 / 10 + 0.02 / 100 + 0.04 / 1.6 + 0.1 / 66, 9);
  });

  const mean = (o: object) => {
    const out: number[] = [];
    for (const seed of [1, 2, 3]) out.push(runSteamProcedure({ seed, trials: 2, ...o }).meanL);
    return out.reduce((a, b) => a + b, 0) / out.length;
  };
  const ideal = mean({});

  test.each([
    ['drops not wiped', { wipeEvery: null }, 'low', 'jet_drops'],
    ['tip under the water', { jetHeight: -0.005 }, 'low', 'jet_drops'],
    ['steam before the tube is warm', { waitSteady: false, trials: 1 }, 'low', 'wet_steam'],
    ['strong flame', { flame: 'high' }, 'low', 'boil_over'],
    ['jet held high', { jetHeight: 0.015 }, 'high', 'splash'],
    ['no stirring', { stirEvery: null }, 'low', 'poor_stirring'],
    ['no insulating screen', { screen: false }, 'high', 'missing_screen'],
    ['θ₂ read as the steam stops', { theta2At: 'early' }, 'low', 'theta2_early'],
    ['θ₂ read minutes later', { theta2At: 'late' }, 'low', 'theta2_late'],
    ['8 °C below, 3 °C above', { startBelow: 8, endAbove: 3 }, 'high', 'unbalanced_range'],
  ] as const)('%s pushes L %s and is tagged', (_name, o, way, tag) => {
    const m = mean(o);
    if (way === 'low') expect(m).toBeLessThan(ideal * 0.995);
    else expect(m).toBeGreaterThan(ideal * 1.005);
    expect(runSteamProcedure({ seed: 1, trials: 1, ...o }).tags).toContain(tag);
  });

  test('converges with the step (true values)', () => {
    const trueL = (dt: number) => {
      const lab = new SteamLab({ seed: 3, dt });
      lab.setFlame('gentle');
      lab.pourWater(lab.waterMassForGap(0.0125));
      coolTo(lab, lab.hidden.roomTemp - 5);
      waitSteady(lab);
      const C = lab.heatCapacity;
      const t1 = lab.state.waterTemp;
      lab.setJet(0.003);
      runSteam(lab, 50, 2, 8);
      lab.setJet(STEAM_PARAMS.jetStart);
      const m = (lab.state.log.steamIn + lab.state.log.wetIn + lab.state.log.dropWater) / 1000;
      const t2 = lab.state.waterTemp;
      return (C * (t2 - t1) - m * S_WATER * (100 - t2)) / m;
    };
    const a = trueL(0.05);
    const b = trueL(0.0125);
    expect(Math.abs(a / b - 1)).toBeLessThan(0.002);
    expect(Math.abs(b / L_TRUE - 1)).toBeLessThan(0.01);
  });

  test('keeps its energy while steaming', () => {
    const lab = new SteamLab({ seed: 5, dt: 0.0125 });
    lab.setFlame('gentle');
    lab.pourWater(lab.waterMassForGap(0.0125));
    coolTo(lab, lab.hidden.roomTemp - 5);
    waitSteady(lab);
    const mc = lab.hidden.calorimeterMass * lab.hidden.calorimeterS;
    const H = () => lab.state.waterMass * S_WATER * lab.state.waterTemp + mc * lab.state.waterTemp;
    const h0 = H();
    const ev0 = lab.state.log.evaporated;
    lab.setJet(0.003);
    runSteam(lab, 60, 2, 8);
    lab.setJet(STEAM_PARAMS.jetStart);
    runSteam(lab, 20, 2);
    const log = lab.state.log;
    const E = log.energy;
    const inflow =
      (log.steamIn / 1000) * (L_TRUE + S_WATER * 100) +
      ((log.wetIn + log.dropWater) / 1000) * S_WATER * 100 +
      E.fromRoom +
      E.fromDew -
      E.toEvap -
      ((log.evaporated - ev0) / 1000) * S_WATER * lab.state.waterTemp;
    expect(Math.abs(H() - h0 - inflow)).toBeLessThan(0.002 * (H() - h0));
  });

  test('is deterministic and restores from a snapshot', () => {
    const a = runSteamProcedure({ seed: 9, trials: 2 });
    const b = runSteamProcedure({ seed: 9, trials: 2 });
    expect(a.meanL).toBe(b.meanL);
    const lab = new SteamLab({ seed: 4 });
    lab.setFlame('gentle');
    lab.pourWater(0.09);
    lab.advance(100);
    const snap = lab.snapshot();
    lab.advance(200);
    const after = structuredClone(lab.state);
    lab.restore(snap);
    lab.advance(200);
    expect(lab.state).toEqual(after);
  });
});
