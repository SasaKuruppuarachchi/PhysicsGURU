/**
 * Sheet 35's theory as pure functions of time: a steady current makes the potential fall evenly
 * along the 4 m wire; a cell's emf fits the drop over one length only, and there no current leaves
 * the cell; the larger emf needs the longer length. The practical's own simulation runs along the
 * film with one worked example: E₂ = 1.08 V, E₁ = 1.50 V (not the student's cells).
 */
import * as THREE from 'three';
import { PotentiometerLab } from '../../../sim/potLab';
import { flight, pulse, ramp, type CameraKey } from '../../../apparatus/film';
import { ACC, DANIELL, potRow, TWO_WAY } from '../../../apparatus/Potentiometer';
import { CELL, GALVO, KEY, PROTECT } from '../../../apparatus/MetreBridge';
import { CAMERA_PRESETS, FOV } from '../scene/cameras';
import { jockeyOnWire, LAYOUT, type SetupItem } from '../scene/layout';
import { jockey, record, Track, turned, wirePts, type Touch } from '../../../apparatus/filmWires';
import { driverTrack, onPot, POSTS, slopeOf, type Bar } from '../../../apparatus/FilmPot';

export const DURATION = 20;
export const GUESS_AT = 8.9;
const BACK = 18.3;
export const BEATS = [
  { at: 0, still: 3 },
  { at: 3.5, still: 5.4 },
  { at: 6, still: 8 },
  { at: GUESS_AT, still: 12.4 },
  { at: 13.2, still: 15.4 },
  { at: 16, still: 17.4 },
  { at: BACK, still: DURATION },
] as const;

// ---------- the circuit ----------
export const E1 = 1.5;
export const E2 = 1.08;
const lab = new PotentiometerLab({ seed: 1, kind: 'compare' });
Object.assign(lab.hidden, { rhoPerCm: 0.05, endA: 0, endB: 0, accE0: 2.05, accR: 0.05 });
lab.hidden.cells = { L: { E0: E1, r0: 2 }, D: { E0: E2, r0: 3 } };
lab.state.accE = 2.05;
lab.state.cells = { L: { E: E1, r: 2 }, D: { E: E2, r: 3 } };
lab.setDriverKey(true);
/** potential gradient, V/cm, and the two balance lengths, cm */
export const K = lab.gradient();
lab.setQ('D');
export const L2 = lab.balancePoint()!;
lab.setQ('C');
export const L1 = lab.balancePoint()!;
lab.setDriverKey(false);

export const KEY_IN = 0.6;
/** Q goes over from the Daniell cell (D) to the Leclanché cell (C) */
export const SWITCH = 9.3;
export const TOUCHES: Touch[] = [
  { x: 140, down: 4.75, up: 5.9 },
  { x: L2, down: 6.5, up: 10.5 },
  { x: L1, down: 11.3, up: BACK - 0.1 },
];
export const jockeyAt = jockey(TOUCHES, (x) => jockeyOnWire(x, 0));

export const now = record(DURATION, (t) => {
  lab.setDriverKey(t >= KEY_IN && t < BACK);
  lab.setQ(t < SWITCH ? 'D' : 'C');
  const j = jockeyAt(t);
  if (!j.pressed) lab.press(false);
  lab.moveJockey(j.x);
  if (j.pressed) lab.press(true);
  lab.step();
  return {
    needle: lab.state.needle,
    galvo: lab.galvoCurrent(),
    wire: lab.driverCurrent(),
  };
});

export const slope = slopeOf(K);
export const grow = (t: number) => ramp(t, 1.5, 3) - ramp(t, 17.6, 18.2);

// ---------- a cell's emf as a bar ----------
/** at A's level over the wire, x cm from A */
export const levelAt = (cm: number) => {
  const p = onPot(cm);
  p.y += slope.top;
  return p;
};
const cellTop = (item: 'lecl' | 'dan') => LAYOUT[item].clone().setY(onPot(0).y + slope.top + 0.02);
/** born over its cell, carried to the jockey, then with it from touch to touch */
function carried(t: number, item: 'lecl' | 'dan', born: number): THREE.Vector3 {
  const j = jockeyAt(t);
  const over = j.pos.clone().setY(onPot(0).y + slope.top);
  const u = ramp(t, born + 0.45, born + 1.15);
  const p = cellTop(item).lerp(over, u);
  p.y += 0.05 * Math.sin(Math.PI * u);
  return p;
}
export const bar2 = (t: number): Bar => {
  const top = t < 9.6 ? carried(t, 'dan', 3.55) : levelAt(L2);
  return { top, volts: E2 * ramp(t, 3.55, 3.95), show: pulse(t, 3.55, 3.8, 17.5, 17.9) };
};
export const bar1 = (t: number): Bar => ({
  top: carried(t, 'lecl', SWITCH),
  volts: E1 * ramp(t, SWITCH, SWITCH + 0.4),
  show: pulse(t, SWITCH, SWITCH + 0.25, 17.5, 17.9),
});

/** the slope's point over the jockey, and the wire over which A's level is drawn */
export const mark = (t: number) => ({
  cm: jockeyAt(t).x,
  show: pulse(t, 4.3, 4.6, 17.5, 17.8) * (jockeyAt(t).pressed ? 1 : 0.6),
});
export const levelRow = (t: number) => (t > 4.3 && t < 17.5 ? potRow(jockeyAt(t).x) : -1);

// ---------- apparatus ----------
export const GALVO_AT = new THREE.Vector3(-0.44, 0, 0.215);
export const GALVO_TURN = -1.15;
export const PROTECT_AT = new THREE.Vector3(-0.18, 0, 0.235);
const up = (v: THREE.Vector3, p: readonly [number, number, number]) =>
  v.clone().add(new THREE.Vector3(...p));
export const T = {
  accPlus: up(LAYOUT.acc, ACC.plus),
  accMinus: up(LAYOUT.acc, ACC.minus),
  k1a: up(LAYOUT.k1, KEY.a),
  k1b: up(LAYOUT.k1, KEY.b),
  ...POSTS,
  Lp: up(LAYOUT.lecl, CELL.plus),
  Lm: up(LAYOUT.lecl, CELL.minus),
  Dp: up(LAYOUT.dan, DANIELL.plus),
  Dm: up(LAYOUT.dan, DANIELL.minus),
  qC: up(LAYOUT.q, TWO_WAY.c),
  qD: up(LAYOUT.q, TWO_WAY.d),
  qCom: up(LAYOUT.q, TWO_WAY.com),
  galvoA: turned(GALVO_AT, GALVO.a, GALVO_TURN),
  galvoB: turned(GALVO_AT, GALVO.b, GALVO_TURN),
  protA: up(PROTECT_AT, PROTECT.a),
  protB: up(PROTECT_AT, PROTECT.b),
};
export const JOCKEY_TOP = 0.095;
export const DRIVER = driverTrack(LAYOUT.k1);
/** the cell's own branch, from Q to the jockey, for the touch at this moment */
const branch = TOUCHES.map((c) => {
  const j = jockeyOnWire(c.x, 0);
  return new Track([
    ...wirePts(T.qCom, T.galvoA),
    ...wirePts(T.galvoB, T.protA),
    ...wirePts(T.protB, j.clone().setY(j.y + JOCKEY_TOP)),
    j,
  ]);
});
export const branchAt = (t: number) =>
  branch[
    Math.max(
      0,
      TOUCHES.findIndex((c) => t < c.up),
    )
  ]!;
/** the galvanometer's current is hundreds of times smaller: in its own, larger scale */
export const GALVO_SPEED = 700;

export const wired = (t: number) => 1 - ramp(t, BACK - 0.15, BACK + 0.45);
export const keyOut = (t: number) => 1 - pulse(t, 0.25, KEY_IN, BACK - 0.1, BACK + 0.3);
/** 0 = Q at C (as step 1 finds it), 1 = at D */
export const toD = (t: number) => 1 - ramp(t, SWITCH - 0.2, SWITCH);
const LEAVE: Record<SetupItem, number> = {
  acc: 0.1,
  k1: 0.14,
  lecl: 0.18,
  dan: 0.22,
  q: 0.26,
  galvo: 0,
  protect: 0.05,
  jockey: 0,
};
export const away = (item: SetupItem, t: number) =>
  ramp(t, BACK + 0.1 + LEAVE[item], BACK + 0.95 + LEAVE[item]);
export const dark = (t: number) => pulse(t, 0.1, 1.1, BACK - 0.1, BACK + 1.1);
export const depth = (t: number) => 0.7 + 0.4 * ramp(t, 1.5, 3);

// ---------- camera ----------
const KEYS: CameraKey[] = [
  { t: 0, target: [-0.42, 0.08, -0.2], dir: [-0.6, 0.6, 1], fit: { w: 0.36, h: 0.36 } },
  { t: 1.2, target: [-0.42, 0.05, -0.14], dir: [-0.9, 0.7, 0.7], fit: { w: 0.32, h: 0.36 } },
  {
    t: 3,
    target: [-0.08, 0.08, -0.04],
    dir: [-1, 0.78, 0.35],
    fit: { w: 0.58, h: 0.6 },
    l: { target: [-0.12, 0.07, 0.03], fit: { w: 0.5, h: 0.84 } },
  },
  {
    t: 4.2,
    target: [-0.05, 0.1, -0.06],
    dir: [-1, 0.72, 0.35],
    fit: { w: 0.52, h: 0.6 },
    l: { target: [-0.12, 0.07, 0.03], fit: { w: 0.5, h: 0.84 } },
  },
  {
    t: 5.8,
    target: [-0.18, 0.1, 0.02],
    dir: [-1, 0.6, 0.45],
    fit: { w: 0.4, h: 0.5 },
    l: { target: [-0.24, 0.08, 0.06], fit: { w: 0.4, h: 0.66 } },
  },
  {
    t: GUESS_AT,
    target: [-0.22, 0.1, 0.03],
    dir: [-1, 0.55, 0.5],
    fit: { w: 0.4, h: 0.48 },
    l: { target: [-0.24, 0.08, 0.06], fit: { w: 0.4, h: 0.66 } },
  },
  {
    t: 11.2,
    target: [0, 0.09, 0],
    dir: [-1, 0.72, 0.5],
    fit: { w: 0.5, h: 0.6 },
    l: { target: [-0.12, 0.07, 0.03], fit: { w: 0.5, h: 0.84 } },
  },
  {
    t: 13,
    target: [0, 0.09, 0],
    dir: [-1, 0.78, 0.5],
    fit: { w: 0.54, h: 0.6 },
    l: { target: [-0.12, 0.07, 0.03], fit: { w: 0.5, h: 0.84 } },
  },
  {
    t: 14.2,
    target: [-0.02, 0.07, -0.03],
    dir: [-1, 0.95, 0.56],
    fit: { w: 0.66, h: 0.6 },
    l: { target: [-0.08, 0.07, 0.02], fit: { w: 0.6, h: 0.84 } },
  },
  {
    t: BACK - 0.2,
    target: [-0.02, 0.07, -0.03],
    dir: [-1, 0.95, 0.62],
    fit: { w: 0.68, h: 0.6 },
    l: { target: [-0.08, 0.07, 0.02], fit: { w: 0.6, h: 0.84 } },
  },
];
export const shotAt = flight(KEYS, CAMERA_PRESETS.setup, DURATION, FOV);
