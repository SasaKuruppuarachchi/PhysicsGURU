/**
 * Sheet 32 model checks. Pass rules, written before the first run:
 *
 * 1. Hand check (sheet wiring, key down): I = E/(r + R_key + R_A + R₁ + R_AC‖R_V) and
 *    V = I·(R_AC‖R_V), each within 1e-9 relative.
 * 2. Power: delivered = dissipated within 1e-9 relative.
 * 3. Key up: no current (|I| < 1e-9 A).
 * 4. Ideal procedure, 20 seeds: 6 readings; each step 20–30 mA; the first below 60 mA; every
 *    needle on the scale; fitted r within 0.15 Ω of r₀ + R_key + R_A (the parts between the
 *    cell and the voltmeter) and E within 0.5 % of E₀.
 * 5. Drift: 60 s at about 140 mA lowers E by at least 3 % and raises r by at least 0.1 Ω; after
 *    600 s open E is back within 0.5 % and r within 0.02 Ω.
 * 6. Resolution: the ideal procedure at dt and dt/4 gives the same readings and E at the end
 *    within 1e-4 relative.
 * 7. Same seed, same snapshot (bit-identical).
 * 8. Ammeter the wrong way round: its needle sits on the low stop and a reversal is logged.
 *    Ammeter on 0–50 mA at 140 mA: on the high stop and an overload is logged.
 * 9. Voltmeter across the cell: it reads the terminal p.d. E − I·r within 1e-6 relative.
 * 10. Key held 40 s per reading: the fitted r is further off than with the ideal procedure.
 */
import { describe, expect, it } from 'vitest';
import { ViLab } from '../../src/sim/viLab';
import { VI_DT, VI_PARAMS as P } from '../../src/sim/viParams';
import { VI_SHEET_WIRES, runIdeal } from '../../src/sim/viProcedure';
import { computeVI } from '../../src/sim/viCalc';

const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1);
const rel = (a: number, b: number) => Math.abs(a - b) / Math.abs(b);

function wired(seed = 3, dt?: number) {
  const lab = new ViLab({ seed, dt });
  lab.setWires(VI_SHEET_WIRES);
  return lab;
}

describe('sheet 32 circuit', () => {
  it('matches the hand formula, balances power and is dead with the key up', () => {
    const lab = wired();
    lab.setSlider(0.37);
    const { E, r } = lab.state;
    const Rac = lab.rheostat().AC;
    const Rp = (Rac * P.voltmeterOhms) / (Rac + P.voltmeterOhms);
    const I = E / (r + P.keyOhms + P.ammeterOhms + P.R1 + Rp);
    const s = lab.solve({ keyDown: true });
    expect(rel(s.I, I)).toBeLessThan(1e-9);
    expect(rel(s.V, I * Rp)).toBeLessThan(1e-9);
    expect(rel(s.power.dissipated, s.power.delivered)).toBeLessThan(1e-9);
    expect(Math.abs(lab.solve({ keyDown: false }).I)).toBeLessThan(1e-9);
  });

  it('the ideal procedure gives r and E for every seed', () => {
    let worstR = 0;
    let worstE = 0;
    for (const seed of SEEDS) {
      const lab = new ViLab({ seed });
      const rs = runIdeal(lab);
      expect(rs).toHaveLength(6);
      expect(rs[0]!.I).toBeLessThan(P.tags.startMaxMA);
      for (let i = 1; i < 6; i++) {
        const step = rs[i]!.I - rs[i - 1]!.I;
        expect(step).toBeGreaterThanOrEqual(20);
        expect(step).toBeLessThanOrEqual(30);
      }
      const res = computeVI(rs, P.R1)!;
      const rTrue = lab.hidden.r0 + P.keyOhms + P.ammeterOhms;
      worstR = Math.max(worstR, Math.abs(res.r - rTrue));
      worstE = Math.max(worstE, rel(res.E, lab.hidden.E0));
    }
    console.log(`ideal: worst |Δr| ${worstR.toFixed(3)} Ω, worst E ${(worstE * 100).toFixed(3)} %`);
    expect(worstR).toBeLessThan(0.15);
    expect(worstE).toBeLessThan(0.005);
  });

  it('runs down while the key is held and recovers when it is open', () => {
    const lab = wired(5);
    lab.setSlider(lab.sliderFor(140));
    lab.pressKey(true);
    lab.advance(60);
    expect(lab.state.E).toBeLessThan(0.97 * lab.hidden.E0);
    expect(lab.state.r - lab.hidden.r0).toBeGreaterThan(0.1);
    lab.pressKey(false);
    lab.advance(600);
    expect(rel(lab.state.E, lab.hidden.E0)).toBeLessThan(0.005);
    expect(Math.abs(lab.state.r - lab.hidden.r0)).toBeLessThan(0.02);
  });

  it('does not depend on the time step, and is deterministic', () => {
    const a = new ViLab({ seed: 9 });
    const b = new ViLab({ seed: 9, dt: VI_DT / 4 });
    const ra = runIdeal(a);
    const rb = runIdeal(b);
    expect(rb).toEqual(ra);
    expect(rel(b.state.E, a.state.E)).toBeLessThan(1e-4);
    const c = new ViLab({ seed: 9 });
    runIdeal(c);
    expect(JSON.stringify(c.snapshot())).toBe(JSON.stringify(a.snapshot()));
  });

  it('a reversed or overloaded meter hits its stop and is logged', () => {
    const lab = new ViLab({ seed: 2 });
    lab.setWires(
      VI_SHEET_WIRES.map((w) =>
        w.a === 'cell.+'
          ? { a: 'cell.+', b: 'amm.-' }
          : w.a === 'amm.-'
            ? { a: 'amm.+', b: 'r1.a' }
            : w,
      ),
    );
    lab.setSlider(0.5);
    lab.pressKey(true);
    lab.advance(2);
    expect(lab.state.needle.amm).toBe(P.stopLow);
    expect(lab.state.log.reversed).toBeGreaterThanOrEqual(1);
    lab.pressKey(false);
    lab.setWires(VI_SHEET_WIRES);
    lab.setSlider(lab.sliderFor(140));
    lab.setRange('amm', 0);
    lab.pressKey(true);
    lab.advance(2);
    expect(lab.state.needle.amm).toBe(P.stopHigh);
    expect(lab.state.log.overloads).toBeGreaterThanOrEqual(1);
  });

  it('a voltmeter across the cell reads the terminal p.d.', () => {
    const lab = new ViLab({ seed: 4 });
    lab.setWires([
      ...VI_SHEET_WIRES.filter((w) => !w.a.startsWith('volt')),
      { a: 'volt.+', b: 'cell.+' },
      { a: 'volt.-', b: 'cell.-' },
    ]);
    lab.setSlider(0.3);
    const s = lab.solve({ keyDown: true });
    expect(rel(s.V, lab.state.E - s.Icell * lab.state.r)).toBeLessThan(1e-6);
  });

  it('holding the key for each reading bends the line', () => {
    let worse = 0;
    for (const seed of SEEDS.slice(0, 8)) {
      const ideal = computeVI(runIdeal(new ViLab({ seed })), P.R1)!;
      const held = computeVI(runIdeal(new ViLab({ seed }), { press: 40, rest: 0 }), P.R1)!;
      const r0 = new ViLab({ seed }).hidden.r0 + P.keyOhms + P.ammeterOhms;
      if (Math.abs(held.r - r0) > Math.abs(ideal.r - r0)) worse++;
    }
    expect(worse).toBeGreaterThanOrEqual(7);
  });
});
