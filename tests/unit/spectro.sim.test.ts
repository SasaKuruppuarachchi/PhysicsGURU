import { describe, expect, it } from 'vitest';
import { Spectrometer, type ScrewId } from '../../src/sim/spectrometer';
import {
  deviationDeg,
  fmtDM,
  incidenceAtMinDeg,
  leastCountMin,
  minDeviationDeg,
  prismAngleMin,
  refractiveIndex,
  turnedMin,
  vernierOf,
  wrap180,
} from '../../src/sim/spectroCalc';
import {
  focusAll,
  level,
  lightSlit,
  pointAt,
  readBoth,
  toMinDeviation,
} from '../../src/sim/spectroProcedure';
import { SPECTRO_PARAMS as P } from '../../src/sim/spectroParams';

const dm = (d: number, m: number) => d * 60 + m;

describe('spectrometer arithmetic (sheets 21(i), 21(ii))', () => {
  it('least count 1′ from 0.5° and 30 over 29', () => {
    expect(leastCountMin()).toBeCloseTo(1, 10);
  });

  it('reads a vernier as main mark + coinciding division', () => {
    expect(vernierOf(17.75)).toEqual({ main: 17.5, div: 15, totalMin: dm(17, 45) });
    expect(vernierOf(340 + 16 / 60)).toEqual({ main: 340, div: 16, totalMin: dm(340, 16) });
    expect(vernierOf(359.999).totalMin).toBe(0);
    expect(fmtDM(dm(60, 22))).toBe('60°22′');
  });

  it('works the sheet 21(i) example: A = 60°22′ or 60°23′', () => {
    const t1 = turnedMin(dm(284, 32), dm(45, 48)); // V₁ passes 360°
    const t2 = turnedMin(dm(105, 22), dm(225, 36));
    expect(t1).toBe(dm(121, 16));
    expect(t2).toBe(dm(120, 14));
    expect(prismAngleMin(t1, t2)).toBeCloseTo(dm(60, 22.5), 6);
  });

  it('works the sheet 21(ii) example: d = 37°30′', () => {
    expect(turnedMin(dm(340, 16), dm(17, 45))).toBe(dm(37, 29));
    expect(turnedMin(dm(197, 45), dm(235, 16))).toBe(dm(37, 31));
    // n of a 60° prism with d_m = 37°30′
    expect(refractiveIndex(dm(60, 0), dm(37, 30))).toBeCloseTo(1.5035, 3);
  });

  it('deviation is least at the symmetric passage', () => {
    const A = 60;
    const n = 1.52;
    const dmin = minDeviationDeg(A, n);
    const i0 = incidenceAtMinDeg(A, n);
    expect(deviationDeg(i0, A, n)).toBeCloseTo(dmin, 9);
    for (const di of [-5, -2, 2, 5]) expect(deviationDeg(i0 + di, A, n)!).toBeGreaterThan(dmin);
    expect(refractiveIndex(A * 60, dmin * 60)).toBeCloseTo(n, 9);
  });
});

describe('Spectrometer sim', () => {
  it('is deterministic from the seed', () => {
    const a = new Spectrometer({ seed: 7, sheet: 'i' });
    const b = new Spectrometer({ seed: 7, sheet: 'i' });
    expect(a.hidden).toEqual(b.hidden);
    expect(a.state).toEqual(b.state);
    expect(new Spectrometer({ seed: 8, sheet: 'i' }).hidden.A).not.toBe(a.hidden.A);
  });

  it('keeps every hidden value in its range and starts out of focus', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const b = new Spectrometer({ seed, sheet: 'i' });
      const h = b.hidden;
      expect(h.A).toBeGreaterThanOrEqual(P.prismAngleDeg[0]);
      expect(h.A).toBeLessThanOrEqual(P.prismAngleDeg[1]);
      expect(h.n).toBeGreaterThanOrEqual(P.nSodium[0]);
      expect(h.n).toBeLessThanOrEqual(P.nSodium[1]);
      expect(b.eyepieceOk()).toBe(false);
      expect(b.telescopeOk()).toBe(false);
      expect(b.collimatorOk()).toBe(false);
      expect(b.slitOk()).toBe(false);
    }
  });

  it('shows the direct image only with the lamp on at the slit', () => {
    const b = new Spectrometer({ seed: 3, sheet: 'i' });
    expect(b.images()).toEqual([]);
    lightSlit(b);
    expect(b.images().map((i) => i.kind)).toEqual(['direct']);
    b.setTelescope(0.5);
    const seen = b.seen();
    expect(seen).toHaveLength(1);
    // the telescope 0.5° anticlockwise of the image: the image is right of the cross-wire
    expect(seen[0]!.x).toBeCloseTo(0.5, 9);
    expect(b.crosswireOffMin('direct')).toBeCloseTo(30, 6);
  });

  it('focus: the slit image is sharp for matched telescope and collimator, parallel only when both right', () => {
    const b = new Spectrometer({ seed: 11, sheet: 'i' });
    b.setObjective(b.hidden.telStar + 2);
    b.setCollimator(b.hidden.colStar + 2);
    expect(b.slitBlur()).toBeCloseTo(0, 9);
    expect(b.telescopeOk()).toBe(false);
    expect(b.collimatorOk()).toBe(false);
    focusAll(b);
    expect(b.eyepieceOk() && b.telescopeOk() && b.collimatorOk() && b.slitOk()).toBe(true);
  });

  it('21(i): the two reflections are 2A apart, and the mean of V₁ and V₂ gives A exactly', () => {
    let crossed = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const b = new Spectrometer({ seed, sheet: 'i' });
      lightSlit(b);
      focusAll(b);
      b.placePrism('apex');
      level(b);
      expect(b.levelled()).toBe(true);
      const ims = b.images();
      const P_ = ims.find((i) => i.kind === 'reflectAB')!;
      const Q = ims.find((i) => i.kind === 'reflectAC')!;
      expect(Math.abs(wrap180(P_.at - Q.at))).toBeCloseTo(2 * b.hidden.A, 9);
      // the levelled images sit on the horizontal cross-wire
      expect(Math.abs(P_.elev) * 60).toBeLessThan(0.01);
      pointAt(b, 'reflectAC');
      const q = { v1: b.reading(1) * 60, v2: b.reading(2) * 60 };
      pointAt(b, 'reflectAB');
      const p = { v1: b.reading(1) * 60, v2: b.reading(2) * 60 };
      if (q.v1 < p.v1) crossed++;
      const t1 = turnedMin(p.v1, q.v1);
      const t2 = turnedMin(p.v2, q.v2);
      // each vernier alone is off by the eccentricity, the mean is not
      expect(Math.abs(t1 / 2 - b.hidden.A * 60)).toBeLessThanOrEqual(b.hidden.ecc * 60 * 2 + 1e-9);
      expect(prismAngleMin(t1, t2)).toBeCloseTo(b.hidden.A * 60, 6);
      // read to the least count, A is within 1′
      pointAt(b, 'reflectAC');
      const qr = readBoth(b);
      pointAt(b, 'reflectAB');
      const pr = readBoth(b);
      const A = prismAngleMin(turnedMin(pr.v1, qr.v1), turnedMin(pr.v2, qr.v2));
      expect(Math.abs(A - b.hidden.A * 60)).toBeLessThanOrEqual(0.5 + 1e-9);
    }
    // V₁ passes 360° between P and Q in about half the attempts
    expect(crossed).toBeGreaterThan(15);
    expect(crossed).toBeLessThan(45);
  });

  it("21(i): levelling by the sheet's order (F and E at P, D and E at Q) converges", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const b = new Spectrometer({ seed, sheet: 'i' });
      lightSlit(b);
      b.placePrism('apex');
      expect(b.levelled()).toBe(false);
      // one screw at a time, each turned until its image sits on the cross-wire (by bisection)
      const zero = (k: ScrewId, face: 'AB' | 'AC') => {
        let lo = -P.screwTravelMm;
        let hi = P.screwTravelMm;
        const f = (h: number) => {
          b.setScrew(k, h);
          return b.faceTilt(face)!;
        };
        const sLo = Math.sign(f(lo));
        for (let it = 0; it < 40; it++) {
          const mid = (lo + hi) / 2;
          if (Math.sign(f(mid)) === sLo) lo = mid;
          else hi = mid;
        }
        b.setScrew(k, (lo + hi) / 2);
      };
      for (let round = 0; round < 6 && !b.levelled(); round++) {
        zero('F', 'AB');
        zero('D', 'AC');
      }
      expect(b.levelled()).toBe(true);
    }
  });

  it('21(ii): the refracted image turns back at minimum deviation', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const b = new Spectrometer({ seed, sheet: 'ii' });
      lightSlit(b);
      focusAll(b);
      b.placePrism('refract', 66);
      expect(b.incidence()).toBeCloseTo(66, 6);
      const want = minDeviationDeg(b.hidden.A, b.hidden.n);
      const d0 = b.deviation()!;
      expect(d0).toBeCloseTo(deviationDeg(66, b.hidden.A, b.hidden.n)!, 6);
      expect(d0).toBeGreaterThan(want);
      // turning the table anticlockwise, the deviation falls, stops and grows again
      const devs: number[] = [];
      b.clampTable(false);
      for (let k = 0; k < 40; k++) {
        b.turnTable(0.5);
        devs.push(b.deviation()!);
      }
      const iMin = devs.indexOf(Math.min(...devs));
      expect(iMin).toBeGreaterThan(0);
      expect(iMin).toBeLessThan(devs.length - 1);
      // the ideal: clamp at the minimum; Q and the direct image read on both verniers
      b.placePrism('refract', 66);
      toMinDeviation(b);
      expect(b.deviation()!).toBeCloseTo(want, 6);
      pointAt(b, 'refracted');
      const q = readBoth(b);
      b.removePrism();
      pointAt(b, 'direct');
      const p = readBoth(b);
      const dmin = (turnedMin(p.v1, q.v1) + turnedMin(p.v2, q.v2)) / 2;
      // each vernier's difference of two readings is within 1′, so is their mean
      expect(Math.abs(dmin - want * 60)).toBeLessThanOrEqual(1 + 1e-9);
      const n = refractiveIndex(b.hidden.A * 60, dmin);
      expect(Math.abs(n - b.hidden.n)).toBeLessThan(0.0015);
    }
  });

  it('21(ii): a collimator not set for parallel light shifts the refracted image', () => {
    const b = new Spectrometer({ seed: 5, sheet: 'ii' });
    lightSlit(b);
    focusAll(b);
    b.placePrism('refract', 66);
    const at = b.refracted()!.at;
    b.setCollimator(b.hidden.colStar + 2);
    expect(Math.abs(wrap180(b.refracted()!.at - at)) * 60).toBeCloseTo(
      2 * P.nonParallelShiftMinPerMm,
      6,
    );
  });

  it('21(ii) starts with the table levelled for the refraction placement', () => {
    const b = new Spectrometer({ seed: 9, sheet: 'ii' });
    expect(b.state.prism).toBeNull();
    b.placePrism('refract', 66);
    expect(b.levelled()).toBe(true);
  });

  it('snapshot and restore', () => {
    const b = new Spectrometer({ seed: 2, sheet: 'i' });
    const snap = b.snapshot();
    b.turnTelescope(10);
    b.placePrism('apex');
    b.restore(snap);
    expect(b.state).toEqual(snap.state);
  });
});

describe('telescope stops', () => {
  it('cannot turn through the collimator', () => {
    const b = new Spectrometer({ seed: 1, sheet: 'i' });
    b.setTelescope(140);
    b.turnTelescope(30);
    expect(b.state.telescope).toBe(152);
    b.setTelescope(220);
    b.turnTelescope(-30);
    expect(b.state.telescope).toBe(208);
    b.setTelescope(10);
    b.turnTelescope(-20);
    expect(b.state.telescope).toBeCloseTo(350, 9);
  });
});
