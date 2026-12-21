/**
 * Sheet 28's theory as pure functions of ONE time value (seconds): ice pieces at 0 °C go into warm
 * water; while they melt they stay at 0 °C; then the melted water warms to the final temperature.
 * Two steps, one after the other, so that each can be seen; the heat balances at every instant.
 */
import * as THREE from 'three';
import { flight, linear, pulse, ramp, type CameraKey } from '../../../apparatus/film';
import { CAL } from '../../../apparatus/Calorimeter';
import { ICE_BOWL } from '../../../apparatus/Ice';
import { CAMERA_PRESETS, FOV } from '../scene/cameras';
import { LAYOUT, type SetupItem } from '../scene/layout';

export const DURATION = 19.4;
/** the film waits here for the student's guess */
export const GUESS_AT = 4.5;

/** Start of each beat (the progress line) and the still that stands for it with reduced motion. */
export const BEATS = [
  { at: 0, still: 2.2 },
  { at: 2.65, still: 4.3 },
  { at: GUESS_AT, still: 6.9 },
  { at: 8.8, still: 10.3 },
  { at: 10.9, still: 13.4 },
  { at: 15, still: 16.4 },
  { at: 17.9, still: DURATION },
] as const;

// ---------- physics ----------
/** a worked example: 5 pieces of 3 g, 150 g of water, a 65 g copper calorimeter (SI units) */
export const P = {
  t1: 35,
  mw: 0.15,
  sw: 4200,
  mc: 0.065,
  sc: 385,
  pieces: 5,
  piece: 0.003,
  L: 3.34e5,
} as const;
export const M_ICE = P.pieces * P.piece;
const C = P.mw * P.sw + P.mc * P.sc;
/** final temperature θ₂: C (θ₁ − θ₂) = m L + m Sw θ₂ */
export const T_END = (C * P.t1 - M_ICE * P.L) / (C + M_ICE * P.sw); // 24.95 °C

export const MELT = { from: GUESS_AT, to: 8.75 };
export const WARM = { from: MELT.to, to: 10.5 };

/** Share of the ice that has melted: the edges shrink, gently at first. */
export const melted = (t: number) => 1 - (1 - linear(t, MELT.from, MELT.to) ** 1.5) ** 3;

/** The melted water: 0 °C while ice is there, then to θ₂, faster while the difference is large. */
function meltWaterTemp(t: number): number {
  const k = 2.4;
  const u = linear(t, WARM.from, WARM.to);
  return (T_END * (1 - Math.exp(-k * u))) / (1 - Math.exp(-k));
}

export function temps(t: number) {
  const m = M_ICE * melted(t);
  const melt = meltWaterTemp(t);
  /** heat taken in by the ice and its water up to now, J */
  const q = m * P.L + m * P.sw * melt;
  return { ice: 0, melt, water: P.t1 - q / C, q };
}
const Q_ALL = temps(DURATION).q;

/** Every arrow carries the same amount of heat, so their number is the heat. */
export const ARROWS = 42;
/** when arrow i reaches the ice (or its water): the i-th portion of heat has come in */
export const ARRIVE: readonly number[] = Array.from({ length: ARROWS }, (_, i) => {
  const want = ((i + 0.5) / ARROWS) * Q_ALL;
  let [a, b] = [MELT.from, WARM.to] as [number, number];
  for (let k = 0; k < 30; k++) {
    const m = (a + b) / 2;
    if (temps(m).q < want) a = m;
    else b = m;
  }
  return b;
});
/** seconds an arrow is on its way */
export const TRAVEL = 0.75;

// ---------- the ice ----------
/** edge of a whole piece, and of a piece now, m */
export const EDGE = Math.cbrt(P.piece / 917);
export const edge = (t: number) => EDGE * Math.cbrt(1 - melted(t));

const AREA = Math.PI * CAL.innerRadius ** 2;
const FLOOR = LAYOUT.calorimeter.y + CAL.bottom;
/** places of the pieces in the water (x, z), clear of the thermometer and the stirrer's rod */
export const SLOTS: readonly (readonly [number, number])[] = [
  [-0.0055, 0.009],
  [-0.021, 0.0015],
  [0.0215, -0.005],
  [-0.0195, -0.0145],
  [0.0065, -0.0125],
];
const LEAVE = (i: number) => 0.05 + (i === 0 ? 0 : 0.75 + 0.2 * i);
const TRIP = 2.5;
/** when piece i touches the water */
export const LANDS = (i: number) => LEAVE(i) + TRIP;

/** The gauze goes up before the pieces come, then comes down and holds them under the water. */
const GAUZE_LOCAL = 0.008;
const GAUZE_HOLD = 0.0275;
const stirrer = (t: number) => {
  const up = 0.112 - (0.112 - GAUZE_HOLD) * ramp(t, 3.3, 4.35);
  // slow strokes while it stirs
  const stir = 0.0035 * pulse(t, 8.6, 9, 10.2, 10.7) * Math.sin((t - 8.6) * 7);
  return up * (1 - ramp(t, CLOSE.from, CLOSE.to)) + stir;
};
export const gauzeY = (t: number) => LAYOUT.calorimeter.y + GAUZE_LOCAL + stirrer(t);

/** Volume in the calorimeter: water, melted ice, and what the pieces push aside. */
export function waterTop(t: number): number {
  let v = P.mw / 1000 + (M_ICE * melted(t)) / 1000;
  for (let i = 0; i < P.pieces; i++) {
    const m = P.piece * (1 - melted(t));
    // afloat a piece pushes aside its own weight of water; held under, its whole volume
    const under = ramp(t, 4, 4.35);
    v += (m / 1000 + (m / 917 - m / 1000) * under) * ramp(t, LANDS(i) - 0.12, LANDS(i) + 0.1);
  }
  return FLOOR + v / AREA;
}
/** depth of the layer of melted water on the floor (0 °C water is heavier than warm water), m */
export const pool = (t: number) => (M_ICE * melted(t)) / 1000 / AREA;
export const poolShown = (t: number) => 1 - ramp(t, WARM.from + 0.5, WARM.to);
export { FLOOR };

const paths = SLOTS.map(([x, z], i) => {
  const b = LAYOUT.iceBowl;
  const a = i * 2.4;
  const r = i === 0 ? 0.004 : 0.014;
  const from = new THREE.Vector3(b.x + Math.cos(a) * r, 0.045, b.z + Math.sin(a) * r + 0.004);
  return new THREE.CatmullRomCurve3(
    [
      from,
      new THREE.Vector3(from.x, ICE_BOWL.height + 0.025, from.z),
      new THREE.Vector3(-0.12, 0.112, 0.045),
      new THREE.Vector3(-0.055, 0.112, 0.022),
      new THREE.Vector3(x, 0.107, z),
      new THREE.Vector3(x, 0.069, z),
    ],
    false,
    'centripetal',
  );
});

/** Centre of piece i: carried by the tongs, afloat, then held under by the gauze. */
export function pieceAt(i: number, t: number, out: THREE.Vector3): THREE.Vector3 {
  const u = linear(t, LEAVE(i), LANDS(i));
  paths[i]!.getPointAt(u + 0.1 * Math.sin(2 * Math.PI * u) * (1 - u), out);
  if (u >= 1) {
    const s = edge(t);
    // nine tenths under water, or against the gauze if that is lower
    const afloat = waterTop(t) - s * 0.417 + 0.0008 * Math.sin(t * 5 + i * 2);
    const sunk = ramp(t, LANDS(i), LANDS(i) + 0.25);
    out.y = Math.min(out.y + (afloat - out.y) * sunk, gauzeY(t) - 0.0015 - s / 2);
  }
  return out;
}
/** The tongs of piece i: how far they lean, and how far they have drawn back after letting go. */
export const tongs = (i: number, t: number) => ({
  /** coming down onto its piece, m */
  above: 0.12 * (1 - ramp(t, LEAVE(i) - 0.4, LEAVE(i))) * Number(i > 0),
  lean: 1.05 * ramp(t, LEAVE(i) + 0.5, LEAVE(i) + 1.6),
  back: ramp(t, LANDS(i) + 0.02, LANDS(i) + 0.6),
});

// ---------- the rest of the bench ----------
/** The calorimeter closes here; behind its wall it is put back to "not started" unseen. */
export const CLOSE = { from: 16.9, to: 17.6 };

export function rig(t: number) {
  const reset = t >= CLOSE.to;
  return {
    cut: pulse(t, 1.5, 2.4, CLOSE.from, CLOSE.to),
    lidAside: 1 - ramp(t, CLOSE.from + 0.2, CLOSE.to + 0.3),
    waterLevel: reset ? 0 : waterTop(t) - FLOOR,
    stir: stirrer(t),
    thermo: reset ? 29 : temps(t).water,
    /** the thermometer stands in the water; lifted out while the equation is in front of it, and
     * at the end, as the practical starts, m */
    lift: 0.1 * ramp(t, 17.3, 18.2) + 0.26 * pulse(t, 10.7, 11.3, 17.2, 18.2),
    /** 1 = theory light (room dark), 0 = the lab as the practical shows it */
    dark: pulse(t, 0.1, 1.2, 17.6, 18.9),
  };
}

const HOME: Record<SetupItem, number> = {
  calorimeter: 0.1,
  supports: 0.25,
  iceBowl: 0,
  paper: 0.1,
};
/** 0 = built up on the bench, 1 = waiting in the tray, as the practical starts */
export const away = (item: SetupItem, t: number) => ramp(t, 17.75 + HOME[item], 18.6 + HOME[item]);

// ---------- camera: it rides with the first piece, dives with it, and stays close ----------
const ride = (t: number, dx: number, dy: number): [number, number, number] => {
  const p = pieceAt(0, t, new THREE.Vector3());
  return [p.x + dx, p.y + dy, p.z];
};
const KEYS: CameraKey[] = [
  { t: 0, target: ride(0, 0, 0.008), dir: [-0.5, 0.3, 1], fit: { w: 0.1, h: 0.13 } },
  { t: 0.6, target: ride(0.6, 0, 0.002), dir: [-0.55, 0.22, 1], fit: { w: 0.09, h: 0.13 } },
  { t: 1.2, target: ride(1.2, 0.004, 0), dir: [-0.5, 0.24, 1], fit: { w: 0.095, h: 0.14 } },
  { t: 1.8, target: ride(1.8, 0.012, 0), dir: [-0.4, 0.34, 1], fit: { w: 0.1, h: 0.15 } },
  { t: 2.7, target: [-0.004, 0.085, 0], dir: [-0.2, 0.42, 1], fit: { w: 0.1, h: 0.16 } },
  { t: 4.4, target: [0, 0.062, 0], dir: [-0.05, 0.06, 1], fit: { w: 0.084, h: 0.13 } },
  { t: 6, target: [-0.002, 0.05, 0], dir: [0.12, 0.015, 1], fit: { w: 0.072, h: 0.12 } },
  { t: 8.4, target: [0, 0.045, 0], dir: [0.14, 0.05, 1], fit: { w: 0.072, h: 0.12 } },
  { t: 10.3, target: [0, 0.046, 0], dir: [0.1, 0.2, 1], fit: { w: 0.078, h: 0.12 } },
  {
    t: 11.4,
    target: [0, 0.103, 0],
    dir: [0, 0.12, 1],
    fit: { w: 0.11, h: 0.24 },
    l: { fit: { w: 0.11, h: 0.2 } },
  },
  {
    t: 16.8,
    target: [0, 0.103, 0],
    dir: [-0.08, 0.16, 1],
    fit: { w: 0.11, h: 0.24 },
    l: { fit: { w: 0.11, h: 0.2 } },
  },
];

export const shotAt = flight(KEYS, CAMERA_PRESETS.setup, DURATION, FOV);
