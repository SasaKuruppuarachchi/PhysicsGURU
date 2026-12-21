/**
 * Sheet 30's theory in 20 seconds (D72), as pure functions of ONE time value (seconds). Room air
 * with its invisible vapour, a polished wall cooled by ice, dew; then why at that temperature: a
 * sample of the room air is cooled until its vapour saturates it. Temperatures and the dew film
 * come from the practical's model (src/sim/dewLab), the vapour from its pressure table.
 */
import * as THREE from 'three';
import { flight, linear, pulse, ramp, type CameraKey } from '../../../apparatus/film';
import { CAL } from '../../../apparatus/Calorimeter';
import { DewLab } from '../../../sim/dewLab';
import { DEW_PARAMS } from '../../../sim/dewParams';
import { svp } from '../../../sim/vapour';
import { fillDew } from '../../../sim/dewProcedure';
import { CAMERA_PRESETS, FOV } from '../scene/cameras';
import { LAYOUT, THERMO_LIFT, type SetupItem } from '../scene/layout';

export const DURATION = 20;
/** the film waits here for the student's guess */
export const GUESS_AT = 5.4;

export const BEATS = [
  { at: 0, still: 2 },
  { at: 2.6, still: GUESS_AT },
  { at: GUESS_AT, still: 7.6 },
  { at: 8.1, still: 10.2 },
  { at: 10.5, still: 14 },
  { at: 14.2, still: 15.5 },
  { at: 15.55, still: 17.2 },
  { at: 18, still: DURATION },
] as const;

// ---------- physics ----------
/** a worked example, not the student's room: θ and the dew point T, °C */
export const P = { theta: 29, T: 23 };
/** relative humidity of the example, % (70.1) */
export const RH = (svp(P.T) / svp(P.theta)) * 100;
/** the sample of air: as many places as the vapour it can have at θ, 20; so 14 are taken */
export const PLACES = 20;
/** molecules that would saturate the sample at a temperature */
export const places = (temp: number) => (PLACES * svp(temp)) / svp(P.theta);
export const TAKEN = Math.round(places(P.T));

interface Sample {
  water: number;
  wall: number;
  /** dew film, in multiples of the film that is just visible */
  film: number;
  /** masses of the pieces in the water, kg */
  ice: number[];
}
/** the practical's own model: small pieces of ice, stirred, until the wall is well misted */
function cool() {
  const lab = new DewLab({ seed: 30 });
  Object.assign(lab.hidden, {
    roomStart: P.theta,
    roomDrift: 0,
    vapourPressure: svp(P.T),
    dewPoint: P.T,
    tapTemp: P.theta - 1,
  });
  lab.setFan(false);
  fillDew(lab);
  lab.state.wallTemp = lab.state.waterTemp;
  const run: Sample[] = [];
  /** seconds at which each piece goes in */
  const drops: number[] = [];
  for (let s = 0; s < 1200; s++) {
    const { state } = lab;
    const film = state.film / DEW_PARAMS.filmVisible;
    run.push({
      water: state.waterTemp,
      wall: state.wallTemp,
      film,
      ice: state.pieces.map((p) => p.mass),
    });
    if (film >= 3) break;
    if (state.pieces.length === 0 && state.wallTemp > P.T - 0.35) {
      lab.addPiece();
      drops.push(s);
    }
    lab.stir();
    lab.advance(1);
  }
  return { run, drops };
}
const { run, drops } = cool();
const COOL = { from: 3, to: GUESS_AT - 0.1 };
/** film times at which the pieces of ice reach the water */
export const ICE_AT = drops.map((s) => COOL.from + (s / (run.length - 1)) * (COOL.to - COOL.from));

export function state(t: number): Sample {
  const x = linear(t, COOL.from, COOL.to) * (run.length - 1);
  const i = Math.min(run.length - 2, Math.floor(x));
  const [a, b] = [run[i]!, run[i + 1]!];
  const mix = (p: number, q: number) => p + (q - p) * (x - i);
  return {
    water: mix(a.water, b.water),
    wall: mix(a.wall, b.wall),
    film: mix(a.film, b.film),
    ice: a.ice,
  };
}

/** The sample of room air goes to the cold wall and takes its temperature on the way. */
export const nearWall = (t: number) => ramp(t, 10.7, 12.7);
export const airTemp = (t: number) => P.theta + (P.T - P.theta) * nearWall(t);

// ---------- apparatus ----------
const LEVEL = (2 / 3) * CAL.innerHeight;
const CLOSE = { from: 17.6, to: 18.2 };

export function rig(t: number) {
  const s = state(t);
  const end = ramp(t, CLOSE.from, CLOSE.to);
  return {
    ...s,
    cut: pulse(t, 5.6, 6.5, CLOSE.from, CLOSE.to),
    level: LEVEL * (1 - end),
    dew: Math.min(1, s.film / 3) * (1 - end),
    ice: t < 15 ? s.ice : [],
    stir: pulse(t, 2.8, 3.1, 5.6, 6.2) * 0.012 * (0.5 - 0.5 * Math.cos(t * 9)),
    thermo: t < CLOSE.to ? s.water : P.theta,
    lift: THERMO_LIFT * ramp(t, 17.9, 18.9),
    /** the vapour everywhere in the room air */
    vapour: pulse(t, 0.2, 0.9, 8, 8.6),
    /** vapour on its way to the cold wall */
    toWall: pulse(t, 5.6, 6, 8, 8.5),
    /** the sample of air at the right, and its twin that goes to the wall */
    box: pulse(t, 8.2, 8.8, 17.5, 18),
    twin: pulse(t, 10.55, 10.7, 17.5, 18),
    /** 1 = the clamp stand is out of the picture, 0 = in its place */
    behind: 1 - ramp(t, 18.2, 19.3),
    dark: pulse(t, 0.1, 1.2, 18, 19.2),
  };
}

const LEAVE: Record<SetupItem, number> = {
  calorimeter: 0.05,
  reference: 0,
  supports: 0.3,
  iceBowl: 0.1,
  screen: 0.12,
};
/** 0 = in the film's place, 1 = waiting in the tray, as the practical starts */
export const away = (item: SetupItem, t: number) => ramp(t, 18.2 + LEAVE[item], 19.2 + LEAVE[item]);

// ---------- the sample of air, drawn as a box of places ----------
export const PITCH = 0.0096;
export const COLS = 4;
export const ROWS = 5;
export const BOX = { w: COLS * PITCH, h: ROWS * PITCH, d: 0.012 };
const BOX_Y = LAYOUT.calorimeter.y + 0.003;
/** left edges: against the cold wall, and out in the room */
const WALL_X = CAL.innerRadius + CAL.wall;
export const BOX_X = { wall: WALL_X + 0.006, room: WALL_X + 0.006 + BOX.w + 0.012 };
/** middle of a box: 0 = in the room, 1 = at the wall */
export const boxAt = (u: number) =>
  new THREE.Vector3(BOX_X.room + (BOX_X.wall - BOX_X.room) * u + BOX.w / 2, BOX_Y + BOX.h / 2, 0);

// ---------- camera ----------
const mid = (BOX_X.room + BOX.w) / 2;
const KEYS: CameraKey[] = [
  { t: 0, target: [-0.045, 0.075, 0], dir: [0.45, 0.42, 1], fit: { w: 0.24, h: 0.32 } },
  { t: 2.2, target: [-0.04, 0.07, 0], dir: [0.2, 0.34, 1], fit: { w: 0.19, h: 0.25 } },
  { t: 4.4, target: [-0.02, 0.06, 0], dir: [0.05, 0.36, 1], fit: { w: 0.14, h: 0.21 } },
  { t: GUESS_AT + 0.1, target: [-0.018, 0.055, 0], dir: [0, 0.26, 1], fit: { w: 0.13, h: 0.2 } },
  {
    t: 7,
    target: [0.042, 0.058, 0],
    dir: [0.12, 0.14, 1],
    fit: { w: 0.095, h: 0.17 },
  },
  { t: 8.1, target: [0.044, 0.058, 0], dir: [0.2, 0.14, 1], fit: { w: 0.095, h: 0.17 } },
  { t: 9.3, target: [0.081, 0.056, 0], dir: [0.22, 0.14, 1], fit: { w: 0.108, h: 0.17 } },
  { t: 10.6, target: [0.079, 0.056, 0], dir: [0.16, 0.13, 1], fit: { w: 0.112, h: 0.17 } },
  { t: 12.4, target: [mid, 0.062, 0], dir: [0.06, 0.12, 1], fit: { w: 0.138, h: 0.17 } },
  { t: 14, target: [mid, 0.062, 0], dir: [0.02, 0.12, 1], fit: { w: 0.138, h: 0.17 } },
  { t: 17.6, target: [mid, 0.062, 0], dir: [-0.06, 0.14, 1], fit: { w: 0.138, h: 0.17 } },
];

export const shotAt = flight(KEYS, CAMERA_PRESETS.setup, DURATION, FOV);
