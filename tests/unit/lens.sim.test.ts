/**
 * Optical bench model (sheets 22(i), 22(ii)). Pass rules, written before the first run:
 * - the thin-lens image matches the hand formula 1/v = 1/u + 1/f exactly (convex f = −15:
 *   u = 30 → v = −30, u = 10 → v = +30; concave f = +15: u = 30 → v = +10);
 * - parallax is zero where the pins coincide, changes sign across it, and "no parallax" holds
 *   within 0.1 cm and not at 0.3 cm;
 * - the ideal procedure over 50 seeds (6 real images + 3 virtual for the convex lens, u chosen
 *   from the rough f as the sheet's first step gives it; 6 mirror readings for the concave lens) gives |f| within 3 % of the true value for every seed and
 *   within 1.5 % on average, with f negative for the convex lens and positive for the concave;
 * - the same seed gives the same lens.
 */
import { describe, expect, it } from 'vitest';
import { LensBench } from '../../src/sim/lensBench';
import { computeFocal, type LensReading } from '../../src/sim/lensCalc';
import { realReading, virtualReading } from '../../src/sim/lensProcedure';

/** A bench with no hidden offsets and a given f (for the hand checks). */
function exact(kind: 'convex' | 'concave', f: number): LensBench {
  const b = new LensBench({ seed: 1, kind });
  (b as { hidden: LensBench['hidden'] }).hidden.f = f;
  b.hidden.centreOffset = 0;
  b.hidden.lean = { object: 0, search: 0, pinB: 0 };
  return b;
}

describe('lens bench: geometry', () => {
  it('matches the thin-lens formula in the sheets convention', () => {
    const b = exact('convex', -15);
    b.setLens(50);
    b.setObject(80);
    expect(b.image().v).toBeCloseTo(-30, 9);
    expect(b.image().real).toBe(true);
    expect(b.image().m).toBeCloseTo(-1, 9);
    b.setObject(60);
    expect(b.image().v).toBeCloseTo(30, 9);
    expect(b.image().m).toBeCloseTo(3, 9);
    const c = exact('concave', 15);
    c.setLens(50);
    c.setObject(80);
    expect(c.image().v).toBeCloseTo(10, 9);
    expect(c.image().m).toBeCloseTo(1 / 3, 9);
  });

  it('parallax vanishes at the image and changes sign across it', () => {
    const b = new LensBench({ seed: 3, kind: 'convex' });
    b.setLens(65);
    b.setObject(95);
    const at = b.idealMatch()!;
    b.setSearch(at);
    expect(Math.abs(b.parallax())).toBeLessThan(0.05);
    expect(b.noParallax()).toBe(true);
    b.setSearch(at + 0.3);
    const p1 = b.parallax();
    expect(b.noParallax()).toBe(false);
    b.setSearch(at - 0.3);
    const p2 = b.parallax();
    expect(Math.sign(p1)).toBe(-Math.sign(p2));
    b.setSearch(at + 0.08);
    expect(b.noParallax()).toBe(true);
    // the mirror method: B's image onto the lens's virtual image
    b.setSearch(null);
    b.setObject(75);
    b.setMirror(60);
    b.setPinB(40);
    const bAt = b.idealMatch()!;
    b.setPinB(bAt);
    expect(Math.abs(b.mirrorImageOfB()! - b.image().at)).toBeLessThan(0.02);
    expect(b.judge()).toEqual([]);
    b.setPinB(bAt + 2);
    expect(b.judge()).toContain('parallax_left');
  });

  it('the same seed gives the same lens', () => {
    const a = new LensBench({ seed: 9, kind: 'convex' });
    const b = new LensBench({ seed: 9, kind: 'convex' });
    expect(b.hidden).toEqual(a.hidden);
    expect(new LensBench({ seed: 9, kind: 'concave' }).hidden.f).toBeGreaterThan(0);
  });
});

function convexRun(seed: number): { f: number; truth: number; n: number } {
  const b = new LensBench({ seed, kind: 'convex' });
  const out: LensReading[] = [];
  // u from the rough f (the image of a distant object, as the sheet does first)
  const rough = Math.round(Math.abs(b.hidden.f));
  b.setLens(65);
  for (const k of [1.4, 1.53, 1.66, 1.79, 1.92, 2.05]) {
    const u = Math.round(rough * k);
    const r = realReading(b, u);
    if (r) out.push(r);
  }
  b.setLens(60);
  for (const k of [0.55, 0.62, 0.7]) {
    const u = Math.round(rough * k);
    const r = virtualReading(b, u, 5);
    if (r) out.push(r);
  }
  const res = computeFocal(out)!;
  return { f: res.f, truth: b.hidden.f, n: out.length };
}

function concaveRun(seed: number): { f: number; truth: number; n: number } {
  const b = new LensBench({ seed, kind: 'concave' });
  const out: LensReading[] = [];
  b.setLens(50);
  for (const u of [15, 20, 25, 30, 35, 40]) {
    const r = virtualReading(b, u, 5);
    if (r) out.push(r);
  }
  const res = computeFocal(out)!;
  return { f: res.f, truth: b.hidden.f, n: out.length };
}

describe('lens bench: ideal procedure accuracy', () => {
  for (const [name, run, n] of [
    ['convex (22 i)', convexRun, 9],
    ['concave (22 ii)', concaveRun, 6],
  ] as const) {
    it(`${name}: |f| within 3 % for 50 seeds, 1.5 % on average`, () => {
      let worst = 0;
      let sum = 0;
      for (let seed = 1; seed <= 50; seed++) {
        const r = run(seed);
        expect(r.n, `seed ${seed}`).toBe(n);
        expect(Math.sign(r.f)).toBe(Math.sign(r.truth));
        const e = Math.abs(r.f / r.truth - 1);
        worst = Math.max(worst, e);
        sum += e;
        expect(e, `seed ${seed}`).toBeLessThanOrEqual(0.03);
      }
      console.log(
        `${name}: worst |f| error ${(worst * 100).toFixed(2)} %, mean ${((sum / 50) * 100).toFixed(2)} %`,
      );
      expect(sum / 50).toBeLessThanOrEqual(0.015);
    });
  }
});
