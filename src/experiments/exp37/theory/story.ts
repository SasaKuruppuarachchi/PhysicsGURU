/**
 * Sheet 37's theory as pure functions of time: alone, the cell balances at the length l₀ that its
 * emf needs; when it also sends a current through R, a part of the emf drops across its own r, so
 * its terminal voltage V balances at a shorter l. The practical's own simulation runs along the
 * film with one worked example: E = 1.5 V, r = 2 Ω, R = 5 Ω (not the student's cell).
 */
import * as THREE from 'three';
import { PotentiometerLab } from '../../../sim/potLab';
import { POT_PARAMS } from '../../../sim/potParams';
import { solveCircuit } from '../../../sim/circuit';
import { flight, pulse, ramp, type CameraKey } from '../../../apparatus/film';
import { ACC, potRow } from '../../../apparatus/Potentiometer';
import { BOX, CELL, GALVO, KEY, PROTECT } from '../../../apparatus/MetreBridge';
import { CAMERA_PRESETS, FOV } from '../scene/cameras';
import { jockeyOnWire, LAYOUT, type SetupItem } from '../scene/layout';
import { jockey, record, Track, turned, wirePts, type Touch } from '../../../apparatus/filmWires';
import { driverTrack, onPot, POSTS, slopeOf, type Bar } from '../../../apparatus/FilmPot';

export const DURATION = 19.4;
export const GUESS_AT = 6.6;
const BACK = 17.7;
export const BEATS = [
  { at: 0, still: 1.9 },
  { at: 2.6, still: 4.4 },
  { at: 5, still: GUESS_AT },
  { at: GUESS_AT, still: 8.8 },
  { at: 9.6, still: 12.6 },
  { at: 13.4, still: 15.2 },
  { at: 15.3, still: 16.8 },
  { at: BACK, still: DURATION },
] as const;

// ---------- the circuit ----------
export const E = 1.5;
export const R = 5;
const SMALL_R = 2;
/** the box's plug of 5 Ω */
export const PLUG = POT_PARAMS.boxCoils.indexOf(5);
const lab = new PotentiometerLab({ seed: 1, kind: 'internal' });
Object.assign(lab.hidden, { rhoPerCm: 0.05, endA: 0, endB: 0, accE0: 2.05, accR: 0.05 });
lab.hidden.cells.L = { E0: E, r0: SMALL_R };
lab.state.accE = 2.05;
lab.state.cells.L = { E, r: SMALL_R };
lab.setBoxTo(R);
lab.setDriverKey(true);
/** potential gradient, V/cm, and the balance lengths without and with R, cm */
export const K = lab.gradient();
export const L0 = lab.balancePoint({ load: false })!;
export const L = lab.balancePoint({ load: true })!;
lab.setDriverKey(false);

export const KEY_IN = 0.3;
/** k₁ joins R across the cell */
export const JOIN = 7;
export const TOUCHES: Touch[] = [
  { x: L0, down: 3.3, up: 10.9 },
  { x: L, down: 11.8, up: BACK - 0.1 },
];
export const jockeyAt = jockey(TOUCHES, (x) => jockeyOnWire(x, 0));

export const now = record(DURATION, (t) => {
  lab.setDriverKey(t >= KEY_IN && t < BACK);
  lab.setLoad(t >= JOIN && t < BACK);
  const j = jockeyAt(t);
  if (!j.pressed) lab.press(false);
  lab.moveJockey(j.x);
  if (j.pressed) lab.press(true);
  lab.step();
  const i = solveCircuit(lab.netlist(), 'B').current;
  return {
    needle: lab.state.needle,
    galvo: lab.galvoCurrent(),
    wire: lab.driverCurrent(),
    /** through R, and through the cell itself */
    box: i.get('box') ?? 0,
    cell: -i.get('L')!,
    /** between the cell's terminals with no current in the galvanometer, V */
    volts: lab.branchEmf(),
  };
});

export const slope = slopeOf(K);
/** down while the camera is at the cell: the slope would stand in front of it */
export const grow = (t: number) => pulse(t, 1.9, 2.9, 5, 5.7) + pulse(t, 9.5, 10.3, 17, 17.6);

// ---------- the cell's voltage as a bar ----------
const AT_CELL = LAYOUT.lecl
  .clone()
  .add(new THREE.Vector3(-0.072, 0, 0.03))
  .setY(onPot(0).y + slope.top);
/** beside the cell, then with the jockey, back at the cell while R is joined, and out again */
function place(t: number): THREE.Vector3 {
  const u = ramp(t, 2.4, 3.3) - ramp(t, 5, 5.8) + ramp(t, 9.6, 10.5);
  const j = jockeyAt(t).pos.setY(AT_CELL.y);
  const p = AT_CELL.clone().lerp(j, u);
  p.y += 0.05 * Math.sin(Math.PI * u);
  return p;
}
/** the terminal voltage: shorter the moment a current flows (eased over a few frames) */
export const terminal = (t: number) =>
  now.volts(t) + (E - now.volts(t)) * (1 - ramp(t, JOIN, JOIN + 0.5));
export const barV = (t: number): Bar => ({
  top: place(t),
  volts: terminal(t) * ramp(t, 0.9, 1.4),
  show: pulse(t, 0.8, 1.1, 17, 17.4),
});
/** the rest of E, dropped across r inside the cell: it stays at the cell */
export const barLost = (t: number): Bar => {
  const v = terminal(t);
  const top = AT_CELL.clone();
  top.y -= v * 0.12;
  return { top, volts: E - v, show: pulse(t, JOIN, JOIN + 0.3, 9.5, 9.9) };
};
export const mark = (t: number) => ({
  cm: jockeyAt(t).x,
  show:
    (pulse(t, 2.9, 3.2, 5, 5.3) + pulse(t, 10.2, 10.5, 17, 17.3)) * (jockeyAt(t).pressed ? 1 : 0.6),
});
export const levelRow = (t: number) =>
  (t > 2.9 && t < 5) || (t > 10.3 && t < 17) ? potRow(jockeyAt(t).x) : -1;

// ---------- apparatus ----------
export const GALVO_AT = new THREE.Vector3(-0.44, 0, 0.215);
export const GALVO_TURN = -1.15;
export const PROTECT_AT = new THREE.Vector3(-0.16, 0, 0.235);
const up = (v: THREE.Vector3, p: readonly [number, number, number]) =>
  v.clone().add(new THREE.Vector3(...p));
export const T = {
  accPlus: up(LAYOUT.acc, ACC.plus),
  accMinus: up(LAYOUT.acc, ACC.minus),
  k3a: up(LAYOUT.k3, KEY.a),
  k3b: up(LAYOUT.k3, KEY.b),
  ...POSTS,
  plus: up(LAYOUT.lecl, CELL.plus),
  minus: up(LAYOUT.lecl, CELL.minus),
  boxA: up(LAYOUT.box, BOX.left),
  boxB: up(LAYOUT.box, BOX.right),
  k1a: up(LAYOUT.k1, KEY.a),
  k1b: up(LAYOUT.k1, KEY.b),
  galvoA: turned(GALVO_AT, GALVO.a, GALVO_TURN),
  galvoB: turned(GALVO_AT, GALVO.b, GALVO_TURN),
  protA: up(PROTECT_AT, PROTECT.a),
  protB: up(PROTECT_AT, PROTECT.b),
};
export const JOCKEY_TOP = 0.095;
export const DRIVER = driverTrack(LAYOUT.k3);
/** outside the cell: + → R → k₁ → − */
export const OUTSIDE = new Track([
  ...wirePts(T.plus, T.boxA),
  up(LAYOUT.box, [-0.082, 0.056, -0.006]),
  up(LAYOUT.box, [0.082, 0.056, -0.006]),
  ...wirePts(T.boxB, T.k1a),
  ...wirePts(T.k1b, T.minus),
]);
/** and through the cell itself, from the zinc rod to the carbon rod */
export const INSIDE = new Track([
  T.minus,
  up(LAYOUT.lecl, [0.026, 0.05, 0.012]),
  up(LAYOUT.lecl, [0.014, 0.032, 0.008]),
  up(LAYOUT.lecl, [0, 0.045, 0]),
  T.plus,
]);
/** the galvanometer's branch from the cell's − terminal to the jockey */
const branch = TOUCHES.map((c) => {
  const j = jockeyOnWire(c.x, 0);
  return new Track([
    ...wirePts(T.minus, T.galvoA),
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
export const GALVO_SPEED = 700;

export const wired = (t: number) => 1 - ramp(t, BACK - 0.15, BACK + 0.45);
export const plugs = (t: number) => ({
  k3: 1 - pulse(t, 0, KEY_IN, BACK - 0.1, BACK + 0.3),
  k1: 1 - pulse(t, JOIN - 0.35, JOIN, BACK - 0.1, BACK + 0.3),
  box: 1 - ramp(t, BACK, BACK + 0.4),
});
const LEAVE: Record<SetupItem, number> = {
  acc: 0.1,
  k3: 0.14,
  lecl: 0.18,
  box: 0.22,
  k1: 0.26,
  galvo: 0,
  protect: 0.05,
  jockey: 0,
};
export const away = (item: SetupItem, t: number) =>
  ramp(t, BACK + 0.1 + LEAVE[item], BACK + 0.95 + LEAVE[item]);
export const dark = (t: number) => pulse(t, 0.1, 1.1, BACK - 0.1, BACK + 1.1);
export const depth = (t: number) => 0.5 + 0.6 * (pulse(t, 1.5, 3, 5, 5.8) + ramp(t, 9.5, 10.4));

// ---------- camera ----------
const KEYS: CameraKey[] = [
  { t: 0, target: [-0.06, 0.12, -0.25], dir: [0.15, 0.42, 1], fit: { w: 0.32, h: 0.32 } },
  {
    t: 1.9,
    target: [-0.1, 0.13, -0.25],
    dir: [-0.25, 0.4, 1],
    fit: { w: 0.27, h: 0.3 },
    l: { target: [-0.06, 0.14, -0.26], fit: { w: 0.34, h: 0.36 } },
  },
  {
    t: 3.3,
    target: [0, 0.09, -0.02],
    dir: [-1, 0.72, 0.42],
    fit: { w: 0.52, h: 0.6 },
    l: { target: [-0.12, 0.07, 0.03], fit: { w: 0.5, h: 0.84 } },
  },
  {
    t: 4.9,
    target: [0, 0.09, -0.02],
    dir: [-1, 0.72, 0.46],
    fit: { w: 0.5, h: 0.6 },
    l: { target: [-0.12, 0.07, 0.03], fit: { w: 0.5, h: 0.84 } },
  },
  {
    t: GUESS_AT,
    target: [0.13, 0.06, -0.26],
    dir: [-0.85, 0.72, 1],
    fit: { w: 0.44, h: 0.4 },
    l: { fit: { w: 0.5, h: 0.42 } },
  },
  {
    t: 8,
    target: [-0.05, 0.1, -0.26],
    dir: [-0.15, 0.46, 1],
    fit: { w: 0.34, h: 0.34 },
    l: { target: [-0.06, 0.14, -0.26], fit: { w: 0.34, h: 0.36 } },
  },
  {
    t: 9.3,
    target: [-0.06, 0.1, -0.26],
    dir: [-0.15, 0.46, 1],
    fit: { w: 0.32, h: 0.34 },
    l: { target: [-0.06, 0.14, -0.26], fit: { w: 0.34, h: 0.36 } },
  },
  {
    t: 10.7,
    target: [0, 0.09, -0.01],
    dir: [-1, 0.72, 0.46],
    fit: { w: 0.52, h: 0.6 },
    l: { target: [-0.12, 0.07, 0.03], fit: { w: 0.5, h: 0.84 } },
  },
  {
    t: 11.9,
    target: [-0.1, 0.1, 0.01],
    dir: [-1, 0.7, 0.46],
    fit: { w: 0.46, h: 0.56 },
    l: { target: [-0.12, 0.07, 0.03], fit: { w: 0.5, h: 0.84 } },
  },
  {
    t: 13.2,
    target: [-0.1, 0.1, 0.01],
    dir: [-1, 0.7, 0.5],
    fit: { w: 0.46, h: 0.56 },
    l: { target: [-0.12, 0.07, 0.03], fit: { w: 0.5, h: 0.84 } },
  },
  {
    t: 14.3,
    target: [0, 0.07, -0.06],
    dir: [-0.95, 0.9, 0.7],
    fit: { w: 0.66, h: 0.6 },
    l: { target: [-0.08, 0.07, 0.02], fit: { w: 0.6, h: 0.86 } },
  },
  {
    t: BACK - 0.2,
    target: [0, 0.07, -0.06],
    dir: [-0.9, 0.9, 0.76],
    fit: { w: 0.68, h: 0.6 },
    l: { target: [-0.08, 0.07, 0.02], fit: { w: 0.6, h: 0.86 } },
  },
];
export const shotAt = flight(KEYS, CAMERA_PRESETS.setup, DURATION, FOV);
