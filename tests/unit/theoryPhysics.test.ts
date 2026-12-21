/** The physics inside the theory intros (D73), checked apart from the code that draws it. */
import { describe, expect, it } from 'vitest';
import * as s22 from '../../src/experiments/exp22/theory/story';
import * as s25 from '../../src/experiments/exp25/theory/story';
import * as s27 from '../../src/experiments/exp27/theory/story';
import * as s28 from '../../src/experiments/exp28/theory/story';
import * as s29 from '../../src/experiments/exp29/theory/story';
import * as s30 from '../../src/experiments/exp30/theory/story';
import * as s33 from '../../src/experiments/exp33/theory/story';
import * as s34 from '../../src/experiments/exp34/theory/story';
import * as s35 from '../../src/experiments/exp35/theory/story';
import * as s37 from '../../src/experiments/exp37/theory/story';

const times = (to: number, step = 0.1) =>
  Array.from({ length: Math.floor(to / step) + 1 }, (_, i) => i * step);

describe('physics of the theory intros', () => {
  it('22: images obey 1/v − 1/u = 1/f, and pin B is as far before the mirror as its image behind', () => {
    for (const v of ['i', 'ii'] as const) {
      const { u, f } = s22.OPTICS[v];
      const img = s22.imageOf(v);
      expect(1 / img.v - 1 / u).toBeCloseTo(1 / f, 9);
    }
    expect(s22.imageOf('i').m).toBeLessThan(0); // real, inverted
    expect(s22.imageOf('ii').m).toBeGreaterThan(0); // virtual, upright, smaller
    expect(s22.imageOf('ii').m).toBeLessThan(1);
    const y = s22.MIRROR_CM - s22.B_CM;
    const x = s22.LENS_CM - s22.MIRROR_CM;
    expect(y - x).toBeCloseTo(s22.imageOf('ii').v, 9);
  });

  it('25: at constant volume the pressure is proportional to the absolute temperature', () => {
    const P = (th: number) => 760 + s25.hAt(th);
    const [a, b, c] = s25.THETA;
    expect(P(b) / P(a)).toBeCloseTo((273 + b) / (273 + a), 3);
    expect(s25.hAt(b) - s25.hAt(a)).toBeCloseTo(s25.hAt(c) - s25.hAt(b), 6);
  });

  it('27: the liquid, with the smaller heat capacity, gets there first', () => {
    for (const t of times(9)) {
      if (t < 5.3) continue;
      const w = s27.state('water', t);
      const l = s27.state('liquid', t);
      expect(l.temp).toBeLessThanOrEqual(w.temp + 1e-6);
    }
    // the sheet's idea: at the same temperature both lose heat at the same rate
    const w = s27.state('water', 9.2);
    const l = s27.state('liquid', 9.2);
    expect(w.temp).toBeCloseTo(l.temp, 1);
    expect(l.flow / w.flow).toBeCloseTo(1, 1);
  });

  it('28: heat lost by water and calorimeter = heat that melts the ice and warms its water', () => {
    const { P, M_ICE } = s28;
    const C = P.mw * P.sw + P.mc * P.sc;
    for (const t of times(s28.DURATION)) {
      const x = s28.temps(t);
      const taken = M_ICE * s28.melted(t) * (P.L + P.sw * x.melt);
      expect(C * (P.t1 - x.water)).toBeCloseTo(taken, 6);
      expect(x.ice).toBe(0);
      if (s28.melted(t) < 1) expect(x.melt).toBeCloseTo(0, 6);
      expect(x.water).toBeGreaterThanOrEqual(x.melt - 1e-6);
    }
    expect(s28.temps(s28.WARM.to).water).toBeCloseTo(s28.T_END, 6);
  });

  it('29: heat given by the steam and its water = heat gained; condensing gives most of it', () => {
    const { P } = s29;
    const C = P.mw * P.sw + P.mc * P.sc;
    for (const t of times(s29.DURATION)) {
      const x = s29.temps(t);
      const given = P.steam * s29.condensed(t) * (P.L + P.sw * (P.ts - x.drops));
      expect(C * (x.water - P.t1)).toBeCloseTo(given, 6);
      expect(x.drops).toBeGreaterThanOrEqual(x.water - 1e-6);
    }
    expect(s29.T_MID - P.t1).toBeGreaterThan(5 * (s29.T_END - s29.T_MID));
  });

  it('30: the vapour taken fills the places at the dew point, not at room temperature', () => {
    expect(s30.TAKEN).toBe(Math.round((s30.RH / 100) * s30.PLACES));
    expect(s30.places(s30.P.theta)).toBeCloseTo(s30.PLACES, 9);
    expect(Math.abs(s30.places(s30.P.T) - s30.TAKEN)).toBeLessThan(0.5);
  });

  it('33: at balance R′/l = R/(100 − l)', () => {
    expect(s33.R_BOX / s33.L).toBeCloseTo(s33.R_COIL / (100 - s33.L), 9);
  });

  it('34: the resistance rises along R₀(1 + αθ) and the balance point follows', () => {
    const [a, b] = s34.THETA;
    const mid = (a + b) / 2;
    expect(s34.resistance(mid)).toBeCloseTo((s34.resistance(a) + s34.resistance(b)) / 2, 9);
    expect(s34.L[1]).toBeGreaterThan(s34.L[0]);
  });

  it('35: E₁/E₂ = l₁/l₂', () => {
    expect(s35.L1 / s35.L2).toBeCloseTo(s35.E1 / s35.E2, 2);
  });

  it('37: with R connected V = E·R/(R + r), so l/l₀ < 1 gives r', () => {
    const r = s37.R * (s37.L0 / s37.L - 1);
    expect(s37.L).toBeLessThan(s37.L0);
    expect(r).toBeCloseTo(2, 1);
  });
});
