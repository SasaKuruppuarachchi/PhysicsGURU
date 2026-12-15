import { describe, expect, it } from 'vitest';
import { procedureScore, readingTally, readingsScore } from '../../src/experiments/exp26/scoring';
import { emptyReadings } from '../../src/experiments/exp26/game';
import type { AttemptRecord } from '../../src/storage/attempt';

const tr = (value: number, truth: number) => ({ t: 0, value, truth, eye: 0 });

describe('exp26 procedure score', () => {
  it('is 1 with no mistakes or hints', () => {
    expect(procedureScore([], 0)).toBe(1);
  });
  it('subtracts each tag once and caps the hint penalty', () => {
    const m: AttemptRecord['mistakes'] = [
      { tag: 'missing_screen', stage: 'setup' },
      { tag: 'missing_screen', stage: 'setup' },
      { tag: 'lid_off', stage: 'mix' },
      { tag: 'parallax', stage: 'heat' }, // readings category: no procedure penalty
    ];
    expect(procedureScore(m, 0)).toBeCloseTo(0.75, 10);
    expect(procedureScore(m, 2)).toBeCloseTo(0.71, 10);
    expect(procedureScore(m, 50)).toBeCloseTo(0.65, 10);
  });
  it('never goes below 0', () => {
    const tags = [
      'early_transfer',
      'overfill',
      'splash',
      'spill',
      'missing_screen',
      'poor_stirring',
      'underfill',
    ] as const;
    expect(
      procedureScore(
        tags.map((tag) => ({ tag, stage: 'x' })),
        10,
      ),
    ).toBe(0);
  });
});

describe('exp26 readings score', () => {
  it('counts missing masses and θR as wrong', () => {
    expect(readingTally(emptyReadings())).toEqual({ ok: 0, total: 4 });
  });
  it('applies the balance and division tolerances', () => {
    const r = emptyReadings();
    r.m1 = { value: 60.01, truth: 60.0, balanced: true }; // ok (0.01 g)
    r.m2 = { value: 160.0, truth: 160.0, balanced: false }; // not balanced
    r.m3 = { value: 260.03, truth: 260.0, balanced: true }; // off by 3 divisions
    r.thetaR = tr(28.1, 28.0); // ok (0.1 °C division)
    r.heating = [tr(99.5, 99.0), tr(98.0, 99.0)]; // ok (0.5 °C division), wrong
    r.table = [tr(33.2, 33.0), tr(33.0, 33.0)]; // wrong, ok
    expect(readingTally(r)).toEqual({ ok: 4, total: 8 });
    expect(readingsScore(r)).toBeCloseTo(4 / 8, 10);
  });
});
