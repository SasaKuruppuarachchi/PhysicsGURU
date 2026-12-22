/** The effect sounds (src/sound, D83): waveforms that can be played, and cues inside their films. */
import { describe, expect, it } from 'vitest';
import { BEDS, HITS, RATE, samplesOf } from '../../src/sound/synth';
import { passed, wordHits } from '../../src/sound/film';
import { changes, RIDER, type LabSounds } from '../../src/sound/lab';
import { cutoffOf, throughWall, WALL } from '../../src/sound/player';
import { EXPERIMENTS } from '../../src/engine/registry';
import type { Theory } from '../../src/engine/theory';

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

const films = Object.entries(
  import.meta.glob<{ default: Theory }>('../../src/experiments/*/theory/{index,i,ii}.{ts,tsx}', {
    eager: true,
  }),
).filter(([, m]) => m.default && 'duration' in m.default);
const labs = Object.entries(
  import.meta.glob<{ SOUNDS: LabSounds<never> }>('../../src/experiments/*/sounds.ts', {
    eager: true,
  }),
);
const runs = import.meta.glob<{ useRun: { getState: () => never } }>(
  '../../src/experiments/*/run.ts',
  { eager: true },
);

describe('every film', () => {
  it('has sounds', () => {
    expect(films).toHaveLength(EXPERIMENTS.length);
    expect(films.filter(([, m]) => !m.default.sounds)).toEqual([]);
  });
  for (const [file, { default: film }] of films) {
    const s = film.sounds!;
    it(`${file.slice(22)}: cues inside the film, each heard once, never crowded`, () => {
      const hits = [
        ...s.hits,
        ...wordHits(
          film.labels((k) => k),
          film.guess?.((k) => k).show[0],
        ),
      ];
      for (const h of hits) {
        expect(h.at).toBeGreaterThan(0);
        expect(h.at).toBeLessThan(film.duration);
      }
      let n = 0;
      for (let t = 0; t < film.duration; t += 1 / 30) n += passed(s, t, t + 1 / 30).length;
      expect(n).toBe(s.hits.length);
      // at most five sounds in any second
      for (const h of hits)
        expect(hits.filter((x) => x.at >= h.at && x.at < h.at + 1).length).toBeLessThanOrEqual(5);
    });
    it(`${file.slice(22)}: no more than full loudness, and silent at its end`, () => {
      for (let t = 0; t <= film.duration; t += 0.1)
        for (const [name, v] of Object.entries(s.beds(t))) {
          expect(v, `${name} at ${t.toFixed(1)}`).toBeGreaterThanOrEqual(-1e-9);
          expect(v, `${name} at ${t.toFixed(1)}`).toBeLessThanOrEqual(1 + 1e-9);
        }
      expect(Object.values(s.beds(film.duration)).every((v) => Math.abs(v) < 1e-9)).toBe(true);
      // a wall is closed (0), open (1) or on its way
      for (let t = 0; t <= film.duration; t += 0.1)
        for (const v of Object.values(s.open?.(t) ?? {})) {
          expect(v).toBeGreaterThanOrEqual(-1e-9);
          expect(v).toBeLessThanOrEqual(1 + 1e-9);
        }
    });
  }
});

describe('a closed wall', () => {
  it('takes the high tones and more than half of the loudness', () => {
    expect(cutoffOf(0)).toBeCloseTo(WALL.from);
    expect(cutoffOf(1)).toBeCloseTo(WALL.to);
    expect(throughWall(0)).toBeLessThan(0.5);
    expect(throughWall(1)).toBe(1);
  });
});

describe('every practical', () => {
  it('has a list of sounds', () => {
    // sheets 21 and 22 have two practicals each on one bench
    expect(labs).toHaveLength(EXPERIMENTS.length - 2);
  });
  for (const [file, { SOUNDS }] of labs) {
    const run = runs[file.replace('sounds.ts', 'run.ts')]!.useRun.getState();
    it(`${file.slice(22)}: begins in silence, and nothing is heard when nothing changes`, () => {
      const { values } = changes(SOUNDS, [], run);
      expect(changes(SOUNDS, values, run).hits).toEqual([]);
      const beds = Object.entries(SOUNDS.beds?.(run, 'setup') ?? {}).filter(([, v]) => v > 0);
      // in practical 30 a fan blows on the calorimeter until the student switches it off
      expect(beds.map(([b]) => b)).toEqual(file.includes('exp30') ? ['fan'] : []);
    });
  }
  it('a mark with `up` is heard one way only', () => {
    const s: LabSounds<{ n: number }> = { marks: [{ hit: 'key', up: true, of: (r) => r.n }] };
    expect(changes(s, [1], { n: 2 }).hits).toHaveLength(1);
    expect(changes(s, [2], { n: 1 }).hits).toHaveLength(0);
  });
  it('a moving rider is the quietest thing on the bench', () => {
    expect(RIDER).toBeLessThan(0.2);
  });
});
