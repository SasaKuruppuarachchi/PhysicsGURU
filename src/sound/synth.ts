/**
 * The effect sounds as calculated waveforms (D83): no audio files, nothing to download, the same
 * every time. Pure TypeScript: the app plays them (player.ts), the tests check them, and
 * scripts/sound-video.mjs mixes them into a video.
 */

/** Short sounds, played once. */
export const HITS = [
  'place', // a stand or vessel put down on the bench
  'clink', // brass on brass: a rider on the beam, a lid
  'click', // a stopwatch button
  'cork', // the stopper out of the tube
  'ignite', // the burner catches
  'splash', // the hot pieces into the water
  'heat', // heat begins to flow
  'key', // a plug or tapping key closes
  'tick', // a knob or a slide moves on by one mark
  'touch', // the jockey's edge on the wire
  'ice', // a piece of ice drops into water
  'light', // a beam appears
  'word', // new words in a film
  'part', // a part of the relation appears
  'found', // the unknown, the answer
] as const;
export type Hit = (typeof HITS)[number];

/** Sounds that go on while something happens; each is a loop without a seam. */
export const BEDS = [
  'flame',
  'boil',
  'pour',
  'stir',
  'slide',
  'fan',
  'steam', // out of a tube
  'trickle', // water running from an outlet
  'patter', // very many small hits: molecules on a wall, electrons on ions
] as const;
export type Bed = (typeof BEDS)[number];

export const RATE = 22050;
const TAU = Math.PI * 2;

/** The same "random" numbers every time (mulberry32). */
function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const empty = (seconds: number) => new Float32Array(Math.round(seconds * RATE));

function noise(seconds: number, seed: number): Float32Array {
  const r = random(seed);
  return empty(seconds).map(() => r() * 2 - 1);
}

/** A band of the noise round `freq` (which may move), `q` = how narrow. */
function band(x: Float32Array, freq: (t: number) => number, q: number): Float32Array {
  // state-variable filter, two passes per sample to stay stable at high frequencies
  let low = 0;
  let mid = 0;
  return x.map((s, i) => {
    const f = 2 * Math.sin((Math.PI * Math.min(freq(i / RATE), RATE / 5)) / (RATE * 2));
    for (let k = 0; k < 2; k++) {
      low += f * mid;
      mid += f * (s - low - mid / q);
    }
    return mid / q;
  });
}
const below = (x: Float32Array, freq: number): Float32Array => {
  const k = 1 - Math.exp((-TAU * freq) / RATE);
  let y = 0;
  return x.map((s) => (y += k * (s - y)));
};
const above = (x: Float32Array, freq: number): Float32Array => {
  const l = below(x, freq);
  return x.map((s, i) => s - l[i]!);
};
const shape = (x: Float32Array, env: (t: number) => number) => x.map((s, i) => s * env(i / RATE));
/** quick rise, then dying away */
const fall = (rise: number, decay: number) => (t: number) =>
  t < rise ? t / rise : Math.exp(-(t - rise) / decay);

/** Add `x` into `out` from `at` seconds; in a loop what runs over the end comes in at the start. */
function mix(out: Float32Array, x: Float32Array, at: number, gain: number, loop = false): void {
  const o = Math.round(at * RATE);
  for (let i = 0; i < x.length; i++) {
    const k = loop ? (o + i) % out.length : o + i;
    if (k < out.length) out[k]! += x[i]! * gain;
  }
}

/** A struck body: its tones, each dying at its own pace. */
function struck(seconds: number, tones: readonly (readonly [f: number, a: number, d: number])[]) {
  return empty(seconds).map((_, i) => {
    const t = i / RATE;
    let s = 0;
    for (const [f, a, d] of tones) s += a * Math.sin(TAU * f * t) * Math.exp(-t / d);
    return s * Math.min(1, t / 0.0015);
  });
}

/** One bubble: a short tone that rises as it closes. */
function bubble(f: number, seconds: number): Float32Array {
  let phase = 0;
  return empty(seconds).map((_, i) => {
    const u = i / RATE / seconds;
    phase += (TAU * f * (1 + 0.9 * u * u)) / RATE;
    return Math.sin(phase) * Math.sin(Math.PI * Math.min(1, u * 6) * 0.5) * (1 - u) ** 2;
  });
}

function bubbles(out: Float32Array, n: number, seed: number, lo: number, hi: number, until = 1) {
  const r = random(seed);
  for (let i = 0; i < n; i++) {
    const at = r() * until * (out.length / RATE);
    mix(out, bubble(lo + (hi - lo) * r() ** 2, 0.03 + 0.06 * r()), at, 0.25 + 0.5 * r(), true);
  }
}

/** Bring the loudest moment to `peak`. */
function level(x: Float32Array, peak: number): Float32Array {
  let m = 0;
  for (const s of x) m = Math.max(m, Math.abs(s));
  return m ? x.map((s) => (s / m) * peak) : x;
}

/** Make a loop: the tail fades into the start. */
function loop(x: Float32Array, seam = 0.25): Float32Array {
  const n = Math.round(seam * RATE);
  const out = x.slice(0, x.length - n);
  for (let i = 0; i < n; i++) {
    const u = i / n;
    out[i] = x[i]! * Math.sqrt(u) + x[x.length - n + i]! * Math.sqrt(1 - u);
  }
  return out;
}

/** a soft bar, as of a marimba: friendly for words and equations */
const bar = (f: number, seconds: number) =>
  struck(seconds, [
    [f, 1, seconds / 4],
    [f * 4, 0.25, seconds / 14],
  ]);

const HIT: Record<Hit, () => Float32Array> = {
  place: () => {
    const x = struck(0.4, [
      [128, 1, 0.06],
      [203, 0.6, 0.045],
      [940, 0.12, 0.05],
      [1530, 0.07, 0.035],
    ]);
    mix(x, shape(below(noise(0.12, 3), 900), fall(0.001, 0.018)), 0, 1.6);
    return level(x, 0.5);
  },
  clink: () =>
    level(
      struck(0.6, [
        [1870, 0.8, 0.12],
        [3010, 1, 0.09],
        [4430, 0.5, 0.06],
        [5980, 0.25, 0.04],
      ]),
      0.22,
    ),
  click: () => {
    const x = struck(0.09, [
      [2350, 1, 0.006],
      [3900, 0.6, 0.004],
    ]);
    mix(x, shape(above(noise(0.02, 5), 2500), fall(0.0005, 0.003)), 0, 0.8);
    mix(x, struck(0.04, [[1900, 1, 0.005]]), 0.045, 0.5);
    return level(x, 0.35);
  },
  cork: () => {
    let phase = 0;
    const x = empty(0.22).map((_, i) => {
      const t = i / RATE;
      phase += (TAU * (190 + 330 * Math.exp(-t / 0.018))) / RATE;
      return Math.sin(phase) * fall(0.002, 0.035)(t);
    });
    mix(
      x,
      shape(
        band(noise(0.08, 7), () => 1400, 1.5),
        fall(0.001, 0.012),
      ),
      0,
      1.2,
    );
    return level(x, 0.5);
  },
  ignite: () => {
    const env = (t: number) => (t < 0.09 ? (t / 0.09) ** 2 : Math.exp(-(t - 0.09) / 0.16));
    const x = shape(
      band(noise(0.9, 11), (t) => 260 + 700 * Math.exp(-t / 0.2), 0.9),
      env,
    );
    mix(x, shape(struck(0.5, [[62, 1, 0.12]]), fall(0.05, 0.1)), 0.03, 0.5);
    return level(x, 0.5);
  },
  splash: () => {
    const x = shape(
      band(noise(1.3, 13), (t) => 1900 * Math.exp(-t / 0.5) + 500, 0.8),
      (t) => fall(0.012, 0.13)(t) + 0.3 * fall(0.12, 0.25)(t),
    );
    const drops = empty(1.3);
    bubbles(drops, 26, 17, 420, 1500, 0.55);
    mix(x, drops, 0.05, 0.45);
    return level(x, 0.6);
  },
  heat: () =>
    level(
      shape(
        band(noise(1.2, 19), (t) => 280 + 520 * Math.sin((Math.PI * t) / 1.2), 2.2),
        (t) => Math.sin(Math.min(1, t / 1.2) * Math.PI) ** 2,
      ),
      0.28,
    ),
  key: () => {
    const x = struck(0.16, [
      [1150, 0.7, 0.016],
      [2620, 0.5, 0.01],
      [310, 0.8, 0.022],
    ]);
    mix(x, shape(above(noise(0.03, 71), 1800), fall(0.0005, 0.004)), 0, 0.6);
    return level(x, 0.36);
  },
  tick: () =>
    level(
      struck(0.05, [
        [1480, 1, 0.005],
        [520, 0.7, 0.008],
      ]),
      0.12,
    ),
  touch: () =>
    level(
      struck(0.28, [
        [2790, 1, 0.035],
        [4180, 0.5, 0.022],
        [690, 0.5, 0.012],
      ]),
      0.2,
    ),
  ice: () => {
    const x = struck(0.6, [
      [3350, 0.35, 0.02],
      [2210, 0.3, 0.025],
    ]);
    mix(
      x,
      shape(
        band(noise(0.35, 73), () => 1100, 0.9),
        fall(0.006, 0.05),
      ),
      0,
      0.5,
    );
    mix(x, bubble(420, 0.12), 0.06, 1);
    mix(x, bubble(610, 0.08), 0.17, 0.5);
    return level(x, 0.42);
  },
  light: () => {
    const x = empty(0.9);
    [1175, 1568, 2349].forEach((f, i) =>
      mix(
        x,
        shape(struck(0.7, [[f, 1, 0.22]]), (t) => Math.min(1, t / 0.12)),
        i * 0.05,
        1,
      ),
    );
    return level(x, 0.12);
  },
  word: () => level(bar(660, 0.22), 0.1),
  part: () => level(bar(784, 0.5), 0.22),
  found: () => {
    const x = empty(1.1);
    [523, 659, 784, 1047].forEach((f, i) => mix(x, bar(f, 0.7), i * 0.09, 1));
    return level(x, 0.3);
  },
};

const BED: Record<Bed, () => Float32Array> = {
  flame: () => {
    const flutter = below(noise(3.25, 23), 7);
    const x = band(noise(3.25, 29), () => 420, 0.7);
    const hiss = above(noise(3.25, 31), 3200);
    return level(loop(x.map((s, i) => (s + hiss[i]! * 0.12) * (1 + 6 * flutter[i]!))), 0.16);
  },
  boil: () => {
    const x = loop(below(noise(3.25, 37), 160)).map((s) => s * 1.2);
    bubbles(x, 70, 41, 180, 620);
    return level(x, 0.26);
  },
  pour: () => {
    const x = loop(band(noise(2.25, 43), () => 1300, 0.8)).map((s) => s * 0.5);
    bubbles(x, 60, 47, 380, 1300);
    return level(x, 0.28);
  },
  // the wire ring goes up and down twice in the loop
  stir: () => {
    const x = loop(band(noise(2.25, 53), () => 650, 1.1)).map(
      (s, i) => s * (0.25 + Math.sin((TAU * i) / RATE) ** 2),
    );
    bubbles(x, 14, 59, 350, 900);
    for (const [at, g] of [
      [0.02, 0.1],
      [1.02, 0.07],
    ] as const)
      mix(
        x,
        struck(0.3, [
          [2240, 1, 0.05],
          [3710, 0.6, 0.03],
        ]),
        at,
        g,
        true,
      );
    return level(x, 0.24);
  },
  fan: () => {
    const x = loop(band(noise(3.25, 79), () => 330, 0.8));
    // the blades: 24 a second, and a low motor tone, whole numbers of turns in the loop
    return level(
      x.map((s, i) => {
        const t = i / RATE;
        return s * (0.8 + 0.2 * Math.sin(TAU * 24 * t)) + 0.05 * Math.sin(TAU * 96 * t);
      }),
      0.17,
    );
  },
  steam: () => {
    const x = above(
      band(noise(3.25, 83), () => 3300, 0.7),
      1200,
    );
    const wave = below(noise(3.25, 89), 5);
    return level(loop(x.map((s, i) => s * (1 + 5 * wave[i]!))), 0.13);
  },
  trickle: () => {
    const x = loop(band(noise(2.25, 97), () => 2100, 1)).map((s) => s * 0.12);
    bubbles(x, 34, 101, 700, 2100);
    return level(x, 0.18);
  },
  patter: () => {
    const x = empty(2);
    const r = random(103);
    for (let i = 0; i < 90; i++) {
      const f = 900 + 1500 * r();
      mix(x, struck(0.05, [[f, 1, 0.008]]), r() * 2, 0.2 + 0.8 * r(), true);
    }
    return level(x, 0.13);
  },
  // metal pieces down a metal chute
  slide: () => {
    const x = loop(band(noise(1.25, 61), () => 1700, 1.2)).map((s) => s * 0.25);
    const r = random(67);
    for (let i = 0; i < 34; i++) {
      const f = 1300 + 2600 * r();
      mix(
        x,
        struck(0.09, [
          [f, 1, 0.012],
          [f * 1.61, 0.5, 0.008],
        ]),
        r(),
        0.3 + 0.6 * r(),
        true,
      );
    }
    return level(x, 0.3);
  },
};

const made = new Map<string, Float32Array>();
/** The samples of a sound (mono, RATE a second), calculated once. */
export function samplesOf(name: Hit | Bed): Float32Array {
  let x = made.get(name);
  if (!x) {
    x = name in HIT ? HIT[name as Hit]() : BED[name as Bed]();
    made.set(name, x);
  }
  return x;
}
