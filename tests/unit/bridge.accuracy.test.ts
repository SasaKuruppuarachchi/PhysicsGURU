/**
 * Circuit solver, straight-line fit, wiring check and the metre bridge of sheet 33.
 *
 * Pass rules, written before the first run:
 * 1. Solver: hand cases exact to 1e-9 (series, parallel, a cell with internal resistance);
 *    power delivered = power dissipated within 1e-9 (relative) for 50 random bridges.
 * 2. Bridge: the bisection balance point matches the end-corrected bridge formula within
 *    0.01 cm for 100 seeds × 3 values of R′ (uniform wire). Hand check: R′ = R, no end
 *    resistance → l = 50.00 cm.
 * 3. Ideal procedure (coarse balance with protection, fine with k₁, taps only, k₂ opened):
 *    every reading within ±0.15 cm of the true balance, no mistake tags; R from the graph within
 *    ±4 % of the hidden R on all 100 seeds (the end corrections bias it), and within ±0.5 % when
 *    the true end corrections are put in (so the bias is the end corrections and nothing else).
 * 4. Mistakes: dragging the jockey → jockey_dragged and a balance moved by the wear;
 *    k₁ closed with R′ far off → galvo_slam and no_protection; k₂ closed 150 s → cell_left_on
 *    and an emf that has fallen by ≥ 0.02 V.
 * 5. Needle: dt vs dt/4 within 0.05 division after 2 s; deterministic from the seed; snapshot.
 * 6. Straight line: exact points give G and C exactly and ΔG = 0; a known noisy set matches the
 *    textbook standard errors.
 */
import { describe, expect, it } from 'vitest';
import { solveCircuit, type CircuitElement } from '../../src/sim/circuit';
import { fitLeastSquares, lineQuality, lineThrough } from '../../src/sim/linefit';
import { checkWiring, netsOf } from '../../src/sim/wiring';
import { MetreBridgeLab } from '../../src/sim/bridgeLab';
import { BRIDGE_PARAMS } from '../../src/sim/bridgeParams';
import { computeBridge, endCorrectedR } from '../../src/sim/bridgeCalc';
import { balanceIdeal, boxValuesFor, tapAt } from '../../src/sim/bridgeProcedure';

describe('circuit solver', () => {
  it('hand cases: series, parallel, a cell with internal resistance', () => {
    const els: CircuitElement[] = [
      { kind: 'cell', id: 'c', a: 'p', b: 'g', E: 1.5, r: 0.5 },
      { kind: 'resistor', id: 'r1', a: 'p', b: 'm', R: 2 },
      { kind: 'resistor', id: 'r2', a: 'm', b: 'g', R: 3 },
      { kind: 'resistor', id: 'r3', a: 'm', b: 'g', R: 6 },
    ];
    const s = solveCircuit(els, 'g');
    // 2 + (3 ∥ 6) = 4 Ω, plus r = 0.5 Ω: I = 1.5 / 4.5
    const I = 1.5 / 4.5;
    expect(s.current.get('r1')!).toBeCloseTo(I, 9);
    expect(s.current.get('c')!).toBeCloseTo(-I, 9);
    expect(s.v.get('m')!).toBeCloseTo(I * 2, 9);
    expect(s.current.get('r2')! + s.current.get('r3')!).toBeCloseTo(I, 9);
    expect(s.power.delivered).toBeCloseTo(s.power.dissipated, 9);
  });

  it('power balance on 50 random bridges', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const lab = new MetreBridgeLab({ seed });
      lab.setBoxTo(5);
      lab.setK2(true);
      lab.setK1(seed % 2 === 0);
      lab.moveJockey(10 + seed);
      lab.press(true);
      const s = solveCircuit(lab.netlist({ E: 1.5 }), 'B');
      expect(Math.abs(s.power.delivered - s.power.dissipated) / s.power.delivered).toBeLessThan(
        1e-9,
      );
    }
  });
});

describe('metre bridge balance', () => {
  it('hand check: R′ = R and no end resistance balance at 50.00 cm', () => {
    const lab = new MetreBridgeLab({ seed: 3 });
    lab.hidden.endA = lab.hidden.endB = 1e-9;
    lab.hidden.R = 5;
    lab.setBoxTo(5);
    expect(lab.balancePoint()!).toBeCloseTo(50, 2);
  });

  it('bisection matches the end-corrected formula within 0.01 cm (100 seeds × 3 R′)', () => {
    let worst = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const lab = new MetreBridgeLab({ seed });
      for (const f of [0.6, 1, 1.6]) {
        if (!lab.setBoxTo(Math.round(lab.hidden.R * f * 10) / 10)) continue;
        const d = Math.abs(lab.balancePoint()! - lab.formulaBalance());
        worst = Math.max(worst, d);
      }
    }
    expect(worst).toBeLessThan(0.01);
  });
});

describe('lumped wire', () => {
  it('gives the same currents as the 100-segment wire (worn, both gap layouts) to 1e-7', () => {
    let worst = 0;
    for (let seed = 1; seed <= 20; seed++)
      for (const boxGap of ['left', 'right'] as const) {
        const lab = new MetreBridgeLab({
          seed,
          boxGap,
          ...(boxGap === 'right' && { unknownR: 95, coils: [1, 2, 2, 5, 10, 20, 20, 50, 100] }),
        });
        lab.setBoxTo(boxGap === 'left' ? 5 : 100);
        lab.setK2(true);
        lab.press(true);
        lab.moveJockey(30);
        lab.moveJockey(46.3); // drags: the wire is now worn there
        for (const x of [0.3, 12.5, 46.31, 50, 77.7, 99.6])
          for (const k1 of [false, true]) {
            const full = solveCircuit(lab.netlist({ x, pressed: true, k1 }), 'B');
            const lump = solveCircuit(lab.lumpedNetlist({ x, pressed: true, k1 }), 'B');
            for (const id of ['galvo', 'cell']) {
              const a = full.current.get(id)!;
              const b = lump.current.get(id)!;
              // relative, or against 1 µA where the current is about zero (at the balance)
              const e = Math.abs(a - b) / Math.max(1e-6, Math.abs(a));
              worst = Math.max(worst, e);
            }
          }
      }
    // not exactly equal: the solver's tiny leak to ground at every node (GMIN) sits at 100 more
    // nodes in the full wire, which shifts the currents by about 1e-8 of themselves
    expect(worst).toBeLessThan(1e-7);
  });
});

describe('metre bridge ideal procedure', () => {
  it('readings within ±0.15 cm, no tags, R within ±4 % (±0.5 % end-corrected), 100 seeds', () => {
    let worstRead = 0;
    let worstR = 0;
    let worstCorr = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const lab = new MetreBridgeLab({ seed });
      // first balance with a guess, estimate R, then six values of R′ near the middle
      lab.setBoxTo(5);
      const l0 = balanceIdeal(lab)!;
      const Rest = (5 * (100 - l0)) / l0;
      const readings = [];
      for (const Rp of boxValuesFor(Rest)) {
        expect(lab.setBoxTo(Rp)).toBe(true);
        lab.advance(5);
        const l = balanceIdeal(lab)!;
        worstRead = Math.max(worstRead, Math.abs(l - lab.balancePoint()!));
        readings.push({ Rp: lab.boxR(), l });
      }
      expect(lab.mistakes(), `seed ${seed}`).toEqual([]);
      const res = computeBridge(readings)!;
      worstR = Math.max(worstR, Math.abs(res.R / lab.hidden.R - 1));
      const corr = endCorrectedR(readings, lab.hidden.endACm, lab.hidden.endBCm)!;
      worstCorr = Math.max(worstCorr, Math.abs(corr / lab.hidden.R - 1));
    }
    expect(worstRead).toBeLessThanOrEqual(0.15);
    expect(worstR).toBeLessThanOrEqual(0.04);
    expect(worstCorr).toBeLessThanOrEqual(0.005);
  }, 60_000);
});

describe('metre bridge mistakes', () => {
  it('dragging the jockey is tagged and wears the wire (the balance moves)', () => {
    const lab = new MetreBridgeLab({ seed: 11 });
    lab.setBoxTo(Math.round(lab.hidden.R * 10) / 10);
    const before = lab.balancePoint()!;
    balanceIdeal(lab, { drag: true });
    expect(lab.mistakes()).toContain('jockey_dragged');
    expect(Math.abs(lab.balancePoint()! - before)).toBeGreaterThan(0.005);
  });

  it('k₁ closed with R′ far from R slams the needle and skips the protection', () => {
    const lab = new MetreBridgeLab({ seed: 12 });
    lab.setBoxTo(0.1);
    lab.setK2(true);
    lab.setK1(true);
    tapAt(lab, 90);
    expect(lab.mistakes()).toEqual(expect.arrayContaining(['galvo_slam', 'no_protection']));
  });

  it('k₂ left closed for 150 s runs the cell down', () => {
    const lab = new MetreBridgeLab({ seed: 13 });
    lab.setBoxTo(5);
    lab.setK2(true);
    const E0 = lab.state.E;
    lab.advance(150);
    expect(lab.mistakes()).toContain('cell_left_on');
    expect(E0 - lab.state.E).toBeGreaterThanOrEqual(0.02);
  });

  it('balancing with protection and taps raises nothing', () => {
    const lab = new MetreBridgeLab({ seed: 14 });
    lab.setBoxTo(Math.round(lab.hidden.R * 10) / 10);
    balanceIdeal(lab);
    expect(lab.mistakes()).toEqual([]);
  });
});

describe('needle and determinism', () => {
  const run = (dtShare: number) => {
    const lab = new MetreBridgeLab({ seed: 21 });
    (lab as { dt: number }).dt = lab.dt * dtShare;
    lab.setBoxTo(5);
    lab.setK2(true);
    lab.setK1(true);
    lab.moveJockey(lab.balancePoint()! + 0.4);
    lab.press(true);
    lab.advance(2);
    return lab.state.needle;
  };
  it('dt vs dt/4 within 0.05 division', () => {
    expect(Math.abs(run(1) - run(0.25))).toBeLessThan(0.05);
  });
  it('same seed, same bridge; snapshot restores', () => {
    const a = new MetreBridgeLab({ seed: 5 });
    const b = new MetreBridgeLab({ seed: 5 });
    expect(a.hidden).toEqual(b.hidden);
    a.setBoxTo(3);
    a.setK2(true);
    a.advance(3);
    const snap = a.snapshot();
    a.advance(10);
    a.restore(snap);
    b.setBoxTo(3);
    b.setK2(true);
    b.advance(3);
    expect(a.state).toEqual(b.state);
  });
  it('the needle stays on the scale and reaches a full-scale deflection when far off', () => {
    const lab = new MetreBridgeLab({ seed: 22 });
    lab.setBoxTo(0.1);
    lab.setK2(true);
    lab.setK1(true);
    lab.moveJockey(95);
    lab.press(true);
    lab.advance(3);
    expect(Math.abs(lab.state.needle)).toBeLessThanOrEqual(BRIDGE_PARAMS.fullScale * 1.1 + 1e-9);
    expect(Math.abs(lab.state.needle)).toBeGreaterThan(BRIDGE_PARAMS.fullScale);
  });
});

describe('straight line', () => {
  it('exact points: G and C exact, ΔG = 0', () => {
    const f = fitLeastSquares([0, 1, 2, 3].map((x) => ({ x, y: 2 * x + 1 })))!;
    expect(f.G).toBeCloseTo(2, 12);
    expect(f.C).toBeCloseTo(1, 12);
    expect(f.dG).toBeCloseTo(0, 12);
  });
  it('a noisy set matches the textbook standard errors', () => {
    // x 1..5, y = 2.1, 3.9, 6.2, 7.8, 10.1: G = 1.99, C = 0.05, Σres² = 0.107, ΔG = √(0.107/3/10)
    const pts = [2.1, 3.9, 6.2, 7.8, 10.1].map((y, i) => ({ x: i + 1, y }));
    const f = fitLeastSquares(pts)!;
    expect(f.G).toBeCloseTo(1.99, 6);
    expect(f.C).toBeCloseTo(0.05, 6);
    expect(f.dG).toBeCloseTo(Math.sqrt(0.107 / 3 / 10), 6);
  });
  it('a student line: gradient error and extra miss', () => {
    const pts = [0, 1, 2].map((x) => ({ x, y: x }));
    const q = lineQuality(pts, lineThrough({ x: 0, y: 0 }, { x: 2, y: 2.2 })!, { G: 1, C: 0 });
    expect(q.gradientError).toBeCloseTo(0.1, 9);
    expect(q.extraMiss).toBeGreaterThan(0);
  });
});

describe('wiring check', () => {
  const spec = {
    terminals: ['cell.+', 'cell.-', 'key.a', 'key.b', 'bridge.A', 'bridge.B'],
    nets: [
      ['cell.+', 'bridge.A'],
      ['cell.-', 'key.a'],
      ['key.b', 'bridge.B'],
    ],
  };
  it('right wiring passes; a missing wire and a short are named', () => {
    const ok = [
      { a: 'cell.+', b: 'bridge.A' },
      { a: 'cell.-', b: 'key.a' },
      { a: 'key.b', b: 'bridge.B' },
    ];
    expect(checkWiring(spec, ok)).toBeNull();
    expect(checkWiring(spec, ok.slice(0, 2))).toEqual({
      kind: 'missing',
      a: 'key.b',
      b: 'bridge.B',
    });
    expect(checkWiring(spec, [...ok, { a: 'cell.+', b: 'cell.-' }])?.kind).toBe('extra');
    expect(netsOf(spec.terminals, ok)).toHaveLength(3);
  });
});
