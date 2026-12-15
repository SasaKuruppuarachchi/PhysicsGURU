/**
 * Small seeded PRNG (mulberry32) with named sub-streams.
 *
 * `fork(label)` derives an independent stream from the seed and a label, so adding a random draw
 * in one place (e.g. splash) never shifts the values drawn elsewhere (e.g. sample mass). This keeps
 * attempts reproducible across code changes as far as possible.
 */

export interface Rng {
  /** uniform in [0, 1) */
  next(): number;
  uniform(min: number, max: number): number;
  int(minIncl: number, maxIncl: number): number;
  pick<T>(items: readonly T[]): T;
  chance(p: number): boolean;
  /** standard normal via Box–Muller */
  normal(mean?: number, sd?: number): number;
  fork(label: string): Rng;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** FNV-1a 32-bit hash, used to combine a seed with a stream label. */
export function hash32(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function createRng(seed: number): Rng {
  const next = mulberry32(seed);
  const rng: Rng = {
    next,
    uniform: (min, max) => min + (max - min) * next(),
    int: (minIncl, maxIncl) => minIncl + Math.floor(next() * (maxIncl - minIncl + 1)),
    pick: <T>(items: readonly T[]): T => {
      if (items.length === 0) throw new Error('pick from empty list');
      return items[Math.floor(next() * items.length)] as T;
    },
    chance: (p) => next() < p,
    normal: (mean = 0, sd = 1) => {
      const u = 1 - next();
      const v = next();
      return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    },
    fork: (label) => createRng(hash32(`${seed >>> 0}:${label}`)),
  };
  return rng;
}

/** A new random 32-bit seed for a fresh attempt (not deterministic — only used to start one). */
export function randomSeed(): number {
  return Math.floor(Math.random() * 4294967296) >>> 0;
}
