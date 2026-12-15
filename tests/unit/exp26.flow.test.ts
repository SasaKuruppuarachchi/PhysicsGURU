import { describe, expect, it } from 'vitest';
import { skipTo, startAttempt } from '../../src/experiments/exp26/flow';
import { emptyGraph, useGame } from '../../src/experiments/exp26/game';
import { useRun } from '../../src/experiments/exp26/run';
import { isAttemptRecord } from '../../src/storage/attempt';
import { tapPoint, submitThetaM } from '../../src/experiments/exp26/stages/s8Graph';
import { vivaIds } from '../../src/experiments/exp26/stages/s10Viva';
import { checkCalc, expectedSteps } from '../../src/experiments/exp26/analysis';
import { CATEGORIES } from '../../src/sim/scoring';

describe('exp26 full auto-filled run (UI logic path, no rendering)', () => {
  it('reaches results with a clean record and S within ±5 % for 30 seeds', async () => {
    const errs: number[] = [];
    for (let seed = 1; seed <= 30; seed++) {
      startAttempt(seed);
      await skipTo('results');
      const g = useGame.getState();
      expect(g.stage).toBe('results');
      const rec = g.record!;
      expect(isAttemptRecord(rec)).toBe(true);
      expect(rec.seed).toBe(seed);
      expect(rec.mistakes).toEqual([]);
      for (const c of CATEGORIES) expect(rec.scores[c], `${seed} ${c}`).toBe(1);
      expect(rec.xp).toBeGreaterThanOrEqual(400);
      const err = (rec.calc.S! - rec.hidden.trueS) / rec.hidden.trueS;
      errs.push(err);
      expect(Math.abs(err), `seed ${seed} ${rec.hidden.material}`).toBeLessThan(0.05);
      expect(rec.graph.thetaM).toBeGreaterThan(rec.readings.thetaR!.value);
      expect(JSON.stringify(rec).length).toBeLessThan(12_000);
    }
    const mean = errs.reduce((a, b) => a + b, 0) / errs.length;
    // Same systematic low bias as the sim-only test (heat losses), not worse.
    expect(mean).toBeLessThan(0);
    expect(mean).toBeGreaterThan(-0.045);
  }, 60_000);
});

function withTable(values: number[]) {
  startAttempt(3);
  const table = values.map((v, i) => ({ t: 15 * (i + 1), value: v, truth: v, eye: 0 }));
  useGame.setState({
    readings: { ...useGame.getState().readings, table },
    graph: emptyGraph(),
    stage: 'graph',
  });
}

describe('exp26 graph stage logic', () => {
  const V = [29.0, 31.5, 32.8, 33.2, 33.1, 33.0, 32.9, 32.8, 32.7];
  it('practice: a wrong θ₁ is tagged and not taken; the maximum is', () => {
    withTable(V);
    useGame.setState({ mode: 'practice' });
    tapPoint(2);
    expect(useGame.getState().graph.theta1T).toBeNull();
    expect(useGame.getState().mistakes.map((m) => m.tag)).toContain('graph_theta1_wrong');
    tapPoint(3);
    expect(useGame.getState().graph.theta1).toBe(33.2);
  });
  it('rising points are tagged; θ₂ comes from the fitted line', () => {
    withTable(V);
    tapPoint(3);
    tapPoint(1); // rising
    expect(useGame.getState().mistakes.map((m) => m.tag)).toContain('graph_rise_points');
    tapPoint(1); // remove it again
    tapPoint(5);
    tapPoint(8);
    const g = useGame.getState().graph;
    expect(g.coolingPoints).toEqual([90, 135]);
    // line through (90, 33.0) and (135, 32.7): θ₂ = 33.0 + 0.3/45·90 = 33.6
    expect(g.theta2).toBeCloseTo(33.6, 2);
  });
  it('θm: entering θ₁ is tagged as no cooling correction; the mean is accepted', () => {
    withTable(V);
    useGame.setState({ mode: 'practice' });
    tapPoint(3);
    tapPoint(5);
    tapPoint(8);
    expect(submitThetaM(33.2)).toBe(false);
    expect(useGame.getState().mistakes.map((m) => m.tag)).toContain('no_cooling_correction');
    expect(submitThetaM(33.4)).toBe(true);
    expect(useGame.getState().graph.thetaMFirstOk).toBe(false);
  });
  it('exam mode accepts a wrong θm (and carries it on)', () => {
    withTable(V);
    useGame.setState({ mode: 'exam' });
    tapPoint(3);
    tapPoint(5);
    tapPoint(8);
    expect(submitThetaM(35)).toBe(true);
    expect(useGame.getState().graph.thetaM).toBe(35);
  });
});

describe('exp26 calculation checker', () => {
  const x = { m1: 60, m2: 160, m3: 260, thetaR: 28, thetaS: 100, thetaM: 33 };
  it('matches the hand example (S = 330.67, corrected ΔS/S = 0.04935)', () => {
    const e = expectedSteps(x, 'corrected');
    expect(e.sampleMass).toBeCloseTo(100, 9);
    expect(e.waterMass).toBeCloseTo(100, 9);
    expect(e.sampleFall).toBeCloseTo(67, 9);
    expect(e.waterRise).toBeCloseTo(5, 9);
    expect(e.S).toBeCloseTo(330.67, 2);
    expect(e.dS / e.S).toBeCloseTo(0.04935, 4);
    expect(expectedSteps(x, 'sheet').dS / e.S).toBeCloseTo(0.00869, 4);
  });
  it('points to the first wrong step', () => {
    const e = expectedSteps(x);
    const right = { ...e };
    expect(checkCalc(right, e).firstWrong).toBe(-1);
    expect(checkCalc({ ...right, sampleFall: 72 }, e)).toMatchObject({ firstWrong: 2, correct: 5 });
    expect(checkCalc({ ...right, S: 331.5, dS: e.dS * 1.04 }, e).firstWrong).toBe(-1); // within tolerance
    expect(checkCalc({ sampleMass: 100 }, e).firstWrong).toBe(1);
  });
});

describe('exp26 viva', () => {
  it('draws 5 distinct questions, the same for the same seed', () => {
    const a = vivaIds(42);
    expect(a).toHaveLength(5);
    expect(new Set(a).size).toBe(5);
    expect(vivaIds(42)).toEqual(a);
    const sets = new Set(Array.from({ length: 20 }, (_, i) => vivaIds(i).join()));
    expect(sets.size).toBeGreaterThan(5);
  });
});

describe('exp26 state reset', () => {
  it('a new attempt clears the graph, calculation and viva', async () => {
    startAttempt(5);
    await skipTo('results');
    startAttempt(6);
    const g = useGame.getState();
    expect(g.stage).toBe('setup');
    expect(g.graph.theta1).toBeNull();
    expect(g.calc.checks).toBe(0);
    expect(g.viva.answers).toEqual([]);
    expect(g.record).toBeNull();
    expect(useRun.getState().seed).toBe(6);
  });
});
