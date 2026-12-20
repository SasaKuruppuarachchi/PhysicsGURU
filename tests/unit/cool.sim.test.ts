import { describe, expect, it } from 'vitest';
import { CoolLab, compareRuns, type CoolRunLog } from '../../src/sim/coolLab';
import { COOL_PARAMS as P } from '../../src/sim/coolParams';
import {
  curveAt,
  liquidSpecificHeat,
  meanSpecificHeat,
  tangentTime,
  type CoolPoint,
} from '../../src/sim/coolCalc';

// Pass rules, written before the first run (engineering-checks):
//  1. same seed → identical state;
//  2. heat lost = fall in heat content, within 0.5 % (lid on);
//  3. DT 0.05 s and 0.0125 s agree within 0.01 °C after 15 min;
//  4. fan speed 2: water 75 → 35 °C in 12–22 min, the liquid in 5–11 min;
//  5. the sheet's procedure done right: s_l within 3 % of the true value on every one of 20
//     seeds, mean error under 1.5 %;
//  6. each mistake moves s_l further than the right procedure does: lid off on the water, the
//     fan changed between runs, a much lower fill of liquid.

const THETAS = [65, 58, 51, 44];
const HALF = 3;

interface RunOpts {
  fan?: number;
  lid?: boolean;
  stirring?: boolean;
  depth?: number;
}

function cool(lab: CoolLab, kind: 'water' | 'liquid', o: RunOpts = {}) {
  lab.setFan(o.fan ?? 2);
  lab.setLid(o.lid ?? true);
  lab.setStirring(o.stirring ?? true);
  lab.pour(kind, o.depth ?? lab.hidden.markDepth);
  lab.advance(10); // hang it and start the stopwatch
  const pts: CoolPoint[] = [];
  for (let t = 0; t < 3600; t += P.readEveryS) {
    const r = lab.readThermometer();
    pts.push({ t, temp: r });
    if (r < P.stopAt) break;
    lab.advance(P.readEveryS);
  }
  const log = lab.state.log as CoolRunLog;
  const mass = Math.round(lab.massTotal * 1e5) / 1e5; // the balance reads to 0.01 g
  lab.empty();
  return { pts, log, mass };
}

function experiment(seed: number, water: RunOpts = {}, liquid: RunOpts = {}) {
  const lab = new CoolLab({ seed });
  const m = Math.round(lab.massEmpty * 1e5) / 1e5;
  const roomStart = Math.round(lab.roomTemp * 5) / 5;
  const w = cool(lab, 'water', water);
  const l = cool(lab, 'liquid', liquid);
  // θ_R = (θ′ + θ″)/2, read to 0.2 °C [sheet]
  const room = (roomStart + Math.round(lab.roomTemp * 5) / 5) / 2;
  const s = THETAS.map((th) => {
    const a = curveAt(w.pts, th, { room });
    const b = curveAt(l.pts, th, { room });
    const tW = a && tangentTime(a.slope, th + HALF, th - HALF);
    const tL = b && tangentTime(b.slope, th + HALF, th - HALF);
    return tW && tL ? liquidSpecificHeat({ m, m1: w.mass, m2: l.mass }, tW, tL) : null;
  });
  const mean = meanSpecificHeat(s.filter((x): x is number => x !== null));
  return { lab, w, l, s, mean, err: mean ? mean.mean / lab.hidden.liquidS - 1 : NaN };
}

describe('cooling lab (sheet 27)', () => {
  it('rule 1: is deterministic from the seed', () => {
    const a = new CoolLab({ seed: 3 });
    const b = new CoolLab({ seed: 3 });
    for (const lab of [a, b]) {
      lab.setFan(2);
      lab.pour('water', lab.hidden.markDepth);
      lab.advance(600);
    }
    expect(a.state).toEqual(b.state);
    expect(a.hidden).toEqual(b.hidden);
  });

  it('rule 2: heat lost equals the fall in heat content', () => {
    const lab = new CoolLab({ seed: 4 });
    lab.setFan(2);
    lab.setStirring(true);
    lab.pour('liquid', lab.hidden.markDepth);
    const c = lab.heatCapacity;
    const t0 = lab.state.temp;
    lab.advance(900);
    const e = lab.state.log!.energy;
    const lost = e.convection + e.radiation + e.bench + e.evaporation;
    const fall = c * (t0 - lab.state.temp);
    expect(Math.abs(lost - fall) / lost).toBeLessThan(0.005);
  });

  it('rule 3: the result does not depend on the time step', () => {
    const run = (dt: number) => {
      const lab = new CoolLab({ seed: 5, dt });
      lab.setFan(2);
      lab.setStirring(true);
      lab.pour('water', lab.hidden.markDepth);
      lab.advance(900);
      return lab.state.temp;
    };
    expect(Math.abs(run(0.05) - run(0.0125))).toBeLessThan(0.01);
  });

  it('rule 4: cools in a lesson-sized time', () => {
    const time = (kind: 'water' | 'liquid') => {
      const lab = new CoolLab({ seed: 6 });
      lab.setFan(2);
      lab.setStirring(true);
      lab.pour(kind, lab.hidden.markDepth);
      while (lab.state.temp > 75) lab.advance(1);
      const t0 = lab.state.t;
      while (lab.state.temp > 35) lab.advance(1);
      return (lab.state.t - t0) / 60;
    };
    const w = time('water');
    const l = time('liquid');
    expect(w).toBeGreaterThan(12);
    expect(w).toBeLessThan(22);
    expect(l).toBeGreaterThan(5);
    expect(l).toBeLessThan(11);
  });

  it('rule 5: the right procedure gives s_l within 3 %', () => {
    let sum = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const r = experiment(seed);
      expect(
        r.s.every((x) => x !== null),
        `seed ${seed}`,
      ).toBe(true);
      expect(Math.abs(r.err), `seed ${seed}`).toBeLessThan(0.03);
      expect(compareRuns(r.w.log, r.l.log)).toEqual([]);
      expect(r.lab.mistakesOf(r.w.log)).toEqual([]);
      sum += Math.abs(r.err);
    }
    expect(sum / 20).toBeLessThan(0.015);
  });

  it('rule 6: each mistake shows in s_l and is tagged', () => {
    const seed = 7;
    const right = Math.abs(experiment(seed).err);
    const lid = experiment(seed, { lid: false });
    expect(lid.err).toBeGreaterThan(right + 0.03);
    expect(lid.lab.mistakesOf(lid.w.log)).toContain('lid_off');
    const fan = experiment(seed, { fan: 2 }, { fan: 3 });
    expect(Math.abs(fan.err)).toBeGreaterThan(right + 0.05);
    expect(compareRuns(fan.w.log, fan.l.log)).toContain('fan_changed');
    const low = experiment(seed, {}, { depth: 0.6 * new CoolLab({ seed }).hidden.markDepth });
    expect(Math.abs(low.err)).toBeGreaterThan(right + 0.01);
    expect(compareRuns(low.w.log, low.l.log)).toContain('unequal_volume');
    const still = experiment(seed, { stirring: false });
    expect(still.lab.mistakesOf(still.w.log)).toContain('poor_stirring');
  });

  it('curveAt finds the gradient of an exact exponential', () => {
    const tau = 500;
    const pts: CoolPoint[] = [];
    for (let t = 0; t <= 1500; t += 30) pts.push({ t, temp: 29 + 50 * Math.exp(-t / tau) });
    const tTrue = -tau * Math.log(21 / 50);
    // with the room temperature: ln(θ − θ_R) is straight, the fit is exact
    const c = curveAt(pts, 50, { room: 29 })!;
    expect(Math.abs(c.t - tTrue)).toBeLessThan(0.01);
    expect(Math.abs(c.slope / (-21 / tau) - 1)).toBeLessThan(1e-6);
    // without it, a quadratic over 4 minutes of a 500 s exponential: under 1 %
    const q = curveAt(pts, 50)!;
    expect(Math.abs(q.t - tTrue)).toBeLessThan(0.5);
    expect(Math.abs(q.slope / (-21 / tau) - 1)).toBeLessThan(0.01);
    expect(curveAt(pts, 90)).toBeNull();
  });
});
