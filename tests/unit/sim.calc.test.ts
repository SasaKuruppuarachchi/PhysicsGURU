import { describe, expect, it } from 'vitest';
import {
  computeError,
  computeS,
  correctedFinal,
  errorCorrected,
  errorSheet,
  firstWrongStep,
  fitLine,
  isClose,
  observedMax,
  DEFAULT_ERROR_FORMULA,
} from '../../src/sim/calc';

// Hand-worked example (see docs/ARCHITECTURE.md):
// m1 = 60.00 g, m2 = 160.00 g, m3 = 260.00 g → sample 100 g, water 100 g
// θR = 28.0 °C, θs = 100.0 °C, θm = 33.0 °C
// C = (100·4200 + 60·385)/1000 = 443.1 J/K;  S = 443.1·5 / (0.1·67) = 330.67 J kg⁻¹ K⁻¹
const R = { m1: 60, m2: 160, m3: 260, thetaR: 28, thetaS: 100 };
const C = { Sw: 4200, Sc: 385 };

describe('main equation', () => {
  it('matches the hand calculation', () => {
    const x = computeS(R, 33, C);
    expect(x.sampleMass).toBeCloseTo(100, 9);
    expect(x.waterMass).toBeCloseTo(100, 9);
    expect(x.sampleFall).toBeCloseTo(67, 9);
    expect(x.waterRise).toBeCloseTo(5, 9);
    expect(x.heatCapacity).toBeCloseTo(443.1, 9);
    expect(x.S).toBeCloseTo(330.6716, 3);
  });
  it('heat given by the sample equals heat taken by calorimeter + water', () => {
    const x = computeS(R, 33, C);
    const given = (x.sampleMass / 1000) * x.S * x.sampleFall;
    const taken = x.heatCapacity * x.waterRise;
    expect(given).toBeCloseTo(taken, 9);
  });
});

describe('cooling correction', () => {
  it('fits a line exactly through linear points and extrapolates to t = 0', () => {
    const pts = [120, 135, 150, 165].map((t) => ({ t, theta: 35 - 0.004 * t }));
    const f = fitLine(pts)!;
    expect(f.slope).toBeCloseTo(-0.004, 12);
    expect(f.intercept).toBeCloseTo(35, 12);
  });
  it('needs at least two distinct times', () => {
    expect(fitLine([{ t: 10, theta: 30 }])).toBeNull();
    expect(
      fitLine([
        { t: 10, theta: 30 },
        { t: 10, theta: 31 },
      ]),
    ).toBeNull();
  });
  it('θm = (θ₁ + θ₂)/2 and θ₁ is the observed maximum', () => {
    expect(correctedFinal(34.2, 34.8)).toBeCloseTo(34.5, 12);
    expect(
      observedMax([
        { t: 15, theta: 30 },
        { t: 30, theta: 34.2 },
        { t: 45, theta: 34.1 },
      ]),
    ).toEqual({ t: 30, theta: 34.2 });
  });
});

describe('error ΔS', () => {
  it('default is the corrected formula', () => {
    expect(DEFAULT_ERROR_FORMULA).toBe('corrected');
  });
  it('corrected: ΔC/C + ΔR/R + ΔM/M + ΔF/F matches the hand calculation', () => {
    const S = computeS(R, 33, C).S;
    const e = errorCorrected(R, 33, S, C);
    // ΔC = 4200·0.02 + 385·0.01 = 87.85 (g·J kg⁻¹ K⁻¹), C = 443100
    expect(e.terms.find((t) => t.key === 'dC_C')!.value).toBeCloseTo(87.85 / 443100, 12);
    expect(e.terms.find((t) => t.key === 'dR_R')!.value).toBeCloseTo(0.2 / 5, 12);
    expect(e.terms.find((t) => t.key === 'dM_M')!.value).toBeCloseTo(0.02 / 100, 12);
    expect(e.terms.find((t) => t.key === 'dF_F')!.value).toBeCloseTo(0.6 / 67, 12);
    expect(e.relative).toBeCloseTo(0.0493535, 6);
    expect(e.dS).toBeCloseTo(0.0493535 * S, 4);
  });
  it('sheet: the formula as printed (θs in place of 100) matches the hand calculation', () => {
    const S = computeS(R, 33, C).S;
    const e = errorSheet(R, 33, S);
    const expected =
      0.01 / 160 + 0.02 / 60 + 0.01 / 100 + 0.01 / 100 + 0.1 / 33 + 0.1 / 28 + 0.1 / 67;
    expect(e.relative).toBeCloseTo(expected, 12);
    expect(e.terms).toHaveLength(7);
  });
  it('the sheet formula underestimates the error several times (teacher question Q1)', () => {
    const S = computeS(R, 33, C).S;
    expect(errorCorrected(R, 33, S, C).relative / errorSheet(R, 33, S).relative).toBeGreaterThan(4);
  });
  it('computeError dispatches on the flag', () => {
    const S = computeS(R, 33, C).S;
    expect(computeError('sheet', R, 33, S, C).relative).toBe(errorSheet(R, 33, S).relative);
    expect(computeError('corrected', R, 33, S, C).relative).toBe(
      errorCorrected(R, 33, S, C).relative,
    );
  });
});

describe('calculation checker', () => {
  const x = computeS(R, 33, C);
  const steps = [
    { key: 'sampleMass' as const, expected: x.sampleMass },
    { key: 'waterMass' as const, expected: x.waterMass },
    { key: 'sampleFall' as const, expected: x.sampleFall },
    { key: 'waterRise' as const, expected: x.waterRise },
    { key: 'S' as const, expected: x.S },
  ];
  it('accepts correct entries (rounded to 0.5 %)', () => {
    expect(
      firstWrongStep(steps, {
        sampleMass: 100,
        waterMass: 100,
        sampleFall: 67,
        waterRise: 5,
        S: 331,
      }),
    ).toBe(-1);
  });
  it('points to the first wrong step', () => {
    expect(
      firstWrongStep(steps, {
        sampleMass: 100,
        waterMass: 160,
        sampleFall: 67,
        waterRise: 5,
        S: 331,
      }),
    ).toBe(1);
    expect(firstWrongStep(steps, { sampleMass: 100, waterMass: 100 })).toBe(2);
    expect(
      firstWrongStep(steps, {
        sampleMass: 100,
        waterMass: 100,
        sampleFall: 67,
        waterRise: 5,
        S: 360,
      }),
    ).toBe(4);
  });
  it('isClose uses relative and absolute tolerances', () => {
    expect(isClose(100.4, 100)).toBe(true);
    expect(isClose(100.6, 100)).toBe(false);
    expect(isClose(0.05, 0, 0.005, 0.05)).toBe(true);
    expect(isClose(Number.NaN, 1)).toBe(false);
  });
});
