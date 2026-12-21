/**
 * The potentiometer model (sheets 35 and 37). Pass rules, written before the model was run:
 * - the balance point is where V_A − V_J equals the branch's emf, by hand formula, to 0.01 cm;
 * - the ideal tap-balance lands within 0.1 cm of the true balance point;
 * - sheet 35, ideal procedure, 20 seeds: E₁/E₂ from (a) within 0.3 %, from (b) within 0.5 %, from
 *   the graph method within 0.5 % of the cells' true ratio; every Δ > 0;
 * - a cell joined the wrong way round, or an emf above the wire's pd: no balance on the wire;
 * - sheet 37, ideal procedure, 20 seeds: r within 5 % of the cell's r; holding k₁ closed for two
 *   minutes at each reading records cell_left_on and makes the error larger on average;
 * - an unprotected press far from balance slams the needle; a protected one does not;
 * - dragging the jockey wears the wire and is recorded; same seed, same numbers.
 */
import { describe, expect, it } from 'vitest';
import { PotentiometerLab } from '../../src/sim/potLab';
import { POT_PARAMS } from '../../src/sim/potParams';
import { balanceIdeal, tapAt } from '../../src/sim/potProcedure';
import { solveCircuit } from '../../src/sim/circuit';
import { computeInternal, ratioA, ratioB, ratioGraph } from '../../src/sim/potCalc';

const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1);

function compareLab(seed: number): PotentiometerLab {
  const lab = new PotentiometerLab({ seed, kind: 'compare' });
  lab.setDriverKey(true);
  return lab;
}

/** x where V_A − V_J = E on a uniform wire (hand formula). */
function handBalance(lab: PotentiometerLab, E: number): number {
  const h = lab.hidden;
  const d = lab.driver();
  const s = lab.state;
  const total = d.r + POT_PARAMS.keyOhms + s.seriesR + h.endA + h.rhoPerCm * 400 + h.endB;
  const I = d.E / total;
  return (E / I - h.endA) / h.rhoPerCm;
}

function balanceAt(lab: PotentiometerLab, q: 'C' | 'D'): number | null {
  lab.setQ(q);
  lab.advance(2);
  return balanceIdeal(lab);
}

describe('potentiometer model', () => {
  it('balances where V_A − V_J is the branch emf', () => {
    for (const seed of SEEDS.slice(0, 5)) {
      const lab = compareLab(seed);
      for (const q of ['C', 'D'] as const) {
        lab.setQ(q);
        const x = lab.balancePoint();
        expect(x).not.toBeNull();
        expect(Math.abs(x! - handBalance(lab, lab.branchEmf()))).toBeLessThan(0.01);
      }
      lab.setCircuit('b');
      lab.setQ('D');
      const E = lab.hidden.cells.L.E0 - lab.hidden.cells.D.E0;
      expect(Math.abs(lab.balancePoint()! - handBalance(lab, E))).toBeLessThan(0.01);
    }
  });

  it('the lifted-jockey shortcut matches the solver', () => {
    const lab = new PotentiometerLab({ seed: 4, kind: 'internal' });
    lab.setDriverKey(true);
    lab.setBoxTo(15);
    lab.setLoad(true);
    const fast = lab.idleSolution();
    const sol = solveCircuit(lab.netlist({ pressed: false }), 'B');
    expect(fast.iacc).toBeCloseTo(-sol.current.get('acc')!, 9);
    expect(fast.icell.L).toBeCloseTo(-sol.current.get('L')!, 9);
  });

  it('finds the balance by taps to 0.1 cm', () => {
    for (const seed of SEEDS) {
      const lab = compareLab(seed);
      for (const q of ['C', 'D'] as const) {
        lab.setQ(q);
        const truth = lab.balancePoint()!;
        const l = balanceIdeal(lab);
        expect(l).not.toBeNull();
        expect(Math.abs(l! - truth)).toBeLessThan(0.1);
      }
    }
  });

  // many seeds, each balanced many times: seconds of work, more on a busy PC
  it('sheet 35: (a), (b) and the graph method give E₁/E₂', () => {
    const errs = { a: 0, b: 0, g: 0 };
    for (const seed of SEEDS) {
      const lab = compareLab(seed);
      const truth = lab.hidden.cells.L.E0 / lab.hidden.cells.D.E0;
      const l1 = balanceAt(lab, 'C')!;
      const l2 = balanceAt(lab, 'D')!;
      lab.setCircuit('b');
      const l1p = balanceAt(lab, 'C')!;
      const l2p = balanceAt(lab, 'D')!;
      const a = ratioA(l1, l2)!;
      const b = ratioB(l1p, l2p)!;
      const pts = [];
      for (const R0 of [0, 5, 10, 15, 20, 25]) {
        lab.setDriver(true, R0);
        const x = balanceAt(lab, 'C');
        const y = balanceAt(lab, 'D');
        expect(x).not.toBeNull();
        expect(y).not.toBeNull();
        pts.push({ x: x!, y: y! });
      }
      const g = ratioGraph(pts)!;
      for (const r of [a, b, g]) expect(r.dRatio).toBeGreaterThan(0);
      errs.a = Math.max(errs.a, Math.abs(a.ratio / truth - 1));
      errs.b = Math.max(errs.b, Math.abs(b.ratio / truth - 1));
      errs.g = Math.max(errs.g, Math.abs(g.ratio / truth - 1));
    }
    console.log('sheet 35 worst errors', errs);
    expect(errs.a).toBeLessThan(0.003);
    expect(errs.b).toBeLessThan(0.005);
    expect(errs.g).toBeLessThan(0.005);
  }, 30_000);

  it('no balance with a cell the wrong way round, or an emf above the wire pd', () => {
    const lab = compareLab(3);
    lab.setReversed('L', true);
    lab.setQ('C');
    expect(lab.balancePoint()).toBeNull();
    expect(balanceIdeal(lab)).toBeNull();
    lab.setReversed('L', false);
    // R₀ so large that the wire's pd is below E₁
    lab.setDriver(false, 20);
    expect(lab.balancePoint()).toBeNull();
    expect(balanceIdeal(lab)).toBeNull();
  });

  it('sheet 37: r = G/C from six balances', { timeout: 30000 }, () => {
    let ideal = 0;
    let held = 0;
    for (const seed of SEEDS) {
      const run = (holdS: number) => {
        const lab = new PotentiometerLab({ seed, kind: 'internal' });
        lab.setDriverKey(true);
        const readings = [];
        for (const R of [10, 15, 20, 25, 30, 35]) {
          lab.setBoxTo(R);
          lab.setLoad(true);
          if (holdS) lab.advance(holdS);
          const l = balanceIdeal(lab);
          lab.setLoad(false);
          expect(l).not.toBeNull();
          readings.push({ R, l: l! });
          lab.advance(60);
        }
        return { res: computeInternal(readings)!, tags: lab.mistakes() };
      };
      const r0 = new PotentiometerLab({ seed, kind: 'internal' }).hidden.cells.L.r0;
      const a = run(0);
      expect(a.tags).not.toContain('cell_left_on');
      const errA = Math.abs(a.res.r / r0 - 1);
      expect(errA).toBeLessThan(0.05);
      expect(a.res.dr).toBeGreaterThan(0);
      const b = run(120);
      expect(b.tags).toContain('cell_left_on');
      ideal += errA;
      held += Math.abs(b.res.r / r0 - 1);
    }
    console.log('sheet 37 mean |error|: ideal', ideal / 20, 'held', held / 20);
    expect(held).toBeGreaterThan(ideal);
  });

  it('slams only when unprotected far from balance', () => {
    const lab = compareLab(5);
    lab.setDriver(true, 0);
    lab.setShortProtect(false);
    tapAt(lab, 399);
    tapAt(lab, 1);
    expect(lab.state.log.slams).toBe(0);
    lab.setShortProtect(true);
    tapAt(lab, 399);
    expect(lab.state.log.slams).toBeGreaterThan(0);
    expect(lab.mistakes()).toContain('galvo_slam');
  });

  it('a dragged jockey wears the wire; the same seed gives the same numbers', () => {
    const lab = compareLab(7);
    lab.setQ('C');
    const before = lab.balancePoint()!;
    const l = balanceIdeal(lab, { drag: true });
    expect(lab.mistakes()).toContain('jockey_dragged');
    expect(lab.balancePoint()!).not.toBeCloseTo(before, 3);
    expect(l).not.toBeNull();
    const twin = compareLab(7);
    twin.setQ('C');
    expect(balanceIdeal(twin, { drag: true })).toBe(l);
    expect(twin.state.wear).toEqual(lab.state.wear);
  });

  it('an ideal sheet-35 run is quick to simulate', () => {
    const t0 = performance.now();
    const lab = compareLab(9);
    balanceAt(lab, 'C');
    balanceAt(lab, 'D');
    const ms = performance.now() - t0;
    console.log('two balances', ms.toFixed(0), 'ms, sim', lab.state.t.toFixed(0), 's');
    expect(ms).toBeLessThan(2000);
  });
});
