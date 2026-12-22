/** The effect sounds (src/sound, D83): waveforms that can be played, and cues inside their films. */
import { describe, expect, it } from 'vitest';
import { BEDS, HITS, RATE, samplesOf } from '../../src/sound/synth';
import { passed } from '../../src/sound/film';
import film from '../../src/experiments/exp26/theory';

describe('the waveforms', () => {
  for (const name of [...HITS, ...BEDS])
    it(`${name}: clean, not too loud, no click at its ends`, () => {
      const x = samplesOf(name);
      let peak = 0;
      let mean = 0;
      for (const s of x) {
        expect(Number.isFinite(s)).toBe(true);
        peak = Math.max(peak, Math.abs(s));
        mean += s / x.length;
      }
      expect(peak).toBeGreaterThan(0.05);
      expect(peak).toBeLessThanOrEqual(0.61);
      expect(Math.abs(mean)).toBeLessThan(0.02);
      if ((HITS as readonly string[]).includes(name)) {
        expect(x.length / RATE).toBeLessThanOrEqual(1.4);
        expect(Math.abs(x[0]!)).toBeLessThan(0.06);
        expect(Math.abs(x[x.length - 1]!)).toBeLessThan(0.02);
      } else {
        // the step over the seam is no larger than the steps inside the loop
        let step = 0;
        for (let i = 1; i < x.length; i++) step = Math.max(step, Math.abs(x[i]! - x[i - 1]!));
        expect(Math.abs(x[0]! - x[x.length - 1]!)).toBeLessThanOrEqual(step);
      }
    });
});

describe('sheet 26’s film', () => {
  const s = film.sounds!;
  it('has its cues in order and inside the film, each played once', () => {
    const at = s.hits.map((h) => h.at);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(at[at.length - 1]).toBeLessThan(film.duration);
    let n = 0;
    for (let t = 0; t < film.duration; t += 1 / 30) n += passed(s, t, t + 1 / 30).length;
    expect(n).toBe(s.hits.length);
  });
  it('is silent at its end, and never asks for more than full loudness', () => {
    for (let t = 0; t <= film.duration; t += 0.1)
      for (const v of Object.values(s.beds(t))) {
        expect(v).toBeGreaterThanOrEqual(-1e-9);
        expect(v).toBeLessThanOrEqual(1);
      }
    expect(Object.values(s.beds(film.duration)).every((v) => Math.abs(v) < 1e-9)).toBe(true);
  });
});
