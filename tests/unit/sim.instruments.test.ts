import { describe, expect, it } from 'vitest';
import {
  CALORIMETER_THERMOMETER as CAL,
  STEAM_THERMOMETER as STEAM,
  FOUR_BEAM,
  balancePointer,
  isBalanced,
  isParallaxAngle,
  parallaxShift,
  readThermometer,
  riderSum,
  ridersFor,
  roundTo,
  stopwatchElapsed,
  threadFraction,
} from '../../src/sim/instruments';
import { createRng } from '../../src/sim/rng';
import { steamTemperature } from '../../src/sim/environment';
import {
  stars,
  weightedTotal,
  precisionBadge,
  xpFor,
  DEFAULT_WEIGHTS,
} from '../../src/sim/scoring';

describe('thermometers', () => {
  it('quantise to the nearest division', () => {
    expect(readThermometer(CAL, 31.234)).toBe(31.2);
    expect(readThermometer(CAL, 31.26)).toBe(31.3);
    expect(readThermometer(STEAM, 99.8)).toBe(100);
    expect(readThermometer(STEAM, 99.7)).toBe(99.5);
    expect(readThermometer(CAL, 60)).toBe(50); // clamped to the scale
  });
  it('eye above the thread reads low, eye below reads high', () => {
    expect(parallaxShift(CAL, 25)).toBeLessThan(0);
    expect(parallaxShift(CAL, -25)).toBeGreaterThan(0);
    expect(readThermometer(CAL, 31.234, 25)).toBe(31.1);
    expect(readThermometer(CAL, 31.234, 0)).toBe(31.2);
    expect(isParallaxAngle(5)).toBe(false);
    expect(isParallaxAngle(-12)).toBe(true);
  });
  it('thread fraction for rendering', () => {
    expect(threadFraction(CAL, 25)).toBeCloseTo(0.5, 12);
    expect(threadFraction(CAL, -5)).toBe(0);
  });
  it('roundTo avoids float noise', () => {
    expect(roundTo(36.3000000001, 0.1)).toBe(36.3);
    expect(roundTo(123.455, 0.01)).toBeCloseTo(123.46, 9);
  });
});

describe('four-beam balance', () => {
  it('riders ↔ reading', () => {
    expect(ridersFor(123.45)).toEqual([1, 2, 3, 45]);
    expect(riderSum([1, 2, 3, 45])).toBe(123.45);
    expect(riderSum(ridersFor(701.55))).toBe(701.55);
  });
  it('balances only within half the resolution', () => {
    expect(isBalanced(123.454, 123.45)).toBe(true);
    expect(isBalanced(123.46, 123.45)).toBe(false);
    expect(balancePointer(123.5, 123.45)).toBeGreaterThan(0);
    expect(balancePointer(100, 200)).toBe(-1);
  });
  it('capacity covers the heaviest m₃', () => {
    const max = FOUR_BEAM.reduce((a, b) => a + (b.positions - 1) * b.step, 0);
    expect(max).toBeGreaterThan(790);
  });
});

describe('stopwatch, rng, environment, scoring', () => {
  it('stopwatch', () => {
    expect(stopwatchElapsed({ startedAt: null, stoppedAt: null }, 50)).toBe(0);
    expect(stopwatchElapsed({ startedAt: 10, stoppedAt: null }, 25)).toBe(15);
    expect(stopwatchElapsed({ startedAt: 10, stoppedAt: 20 }, 99)).toBe(10);
  });
  it('rng: deterministic, and forks are independent of draws on the parent', () => {
    const a = createRng(9);
    const b = createRng(9);
    expect([a.next(), a.next()]).toEqual([b.next(), b.next()]);
    const c = createRng(9);
    const forkBefore = c.fork('x').next();
    c.next();
    expect(c.fork('x').next()).toBe(forkBefore);
    expect(createRng(9).fork('y').next()).not.toBe(forkBefore);
    const r = createRng(1);
    for (let i = 0; i < 1000; i++) {
      const v = r.int(1, 3);
      expect(v >= 1 && v <= 3).toBe(true);
    }
  });
  it('steam temperature falls ~1 °C per 300 m', () => {
    expect(steamTemperature(0)).toBe(100);
    expect(steamTemperature(300)).toBeCloseTo(99, 9);
    expect(steamTemperature(1890)).toBeCloseTo(93.7, 9); // Nuwara Eliya
  });
  it('stars, weighted total, badge, XP', () => {
    expect([stars(0.95), stars(0.75), stars(0.5), stars(0.1)]).toEqual([3, 2, 1, 0]);
    expect(Object.values(DEFAULT_WEIGHTS).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    expect(
      weightedTotal({ procedure: 1, readings: 1, graph: 1, calculation: 1, viva: 1 }),
    ).toBeCloseTo(1, 12);
    expect(
      weightedTotal({ procedure: 0, readings: 1, graph: 1, calculation: 1, viva: 1 }),
    ).toBeCloseTo(0.75, 12);
    expect(precisionBadge(390, 20, 385)).toBe(true);
    expect(precisionBadge(420, 20, 385)).toBe(false);
    expect(xpFor(1, true)).toBe(450);
    expect(xpFor(0, false)).toBe(100);
  });
});
