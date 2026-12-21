/**
 * Sheet 27's theory in 20 seconds (D72), as pure functions of ONE time value (seconds). The same
 * calorimeter hangs in the fan's wind twice, side by side: with hot water, and with the same volume
 * of hot liquid. Both race down to the same temperature; at the same temperature both lose heat at
 * the same rate. Temperatures and heat flow come from the practical's own model (src/sim/coolLab).
 */
import * as THREE from 'three';
import { flight, linear, pulse, ramp, type CameraKey } from '../../../apparatus/film';
import { CoolLab, type Contents } from '../../../sim/coolLab';
import { THERMO_ZERO_Y } from '../../../apparatus/Thermometer';
import { CONFIG } from '../content';
import { CAMERA_PRESETS, FOV } from '../scene/cameras';
import { LAYOUT, THERMO_IN, TRAY } from '../scene/layout';
import { SPEC } from '../truth';

export const DURATION = 20;
/** the film waits here for the student's guess */
export const GUESS_AT = 5;

export const BEATS = [
  { at: 0, still: 2 },
  { at: 2.5, still: GUESS_AT },
  { at: GUESS_AT, still: 7.6 },
  { at: 9.3, still: 11.2 },
  { at: 12, still: 14.6 },
  { at: 15, still: 16.6 },
  { at: 17.7, still: DURATION },
] as const;

// ---------- physics: two runs of the practical's own model ----------
/** the race: from this temperature down to this one, °C */
export const FROM = 75;
export const TO = 50;
/** height of the contents (the mark is 1.25 cm below the rim), m; the same for both */
export const DEPTH = 0.0625;

interface Run {
  /** every second: temperature, °C, and heat given out per second, W */
  temp: number[];
  power: number[];
  /** seconds from FROM to TO */
  time: number;
}

/** One run with the fan at the practical's speed, stirred, lid on. `s_l` is a round example. */
function cool(kind: Exclude<Contents, 'none'>): Run {
  const lab = new CoolLab({ seed: 27, dt: 0.5 });
  Object.assign(lab.hidden, { roomStart: 29, roomDrift: 0, calorimeterMass: 0.065, liquidS: 2000 });
  lab.setFan(CONFIG.fanSpeed);
  lab.setStirring(true);
  lab.pour(kind, DEPTH);
  lab.state.temp = FROM;
  const run: Run = { temp: [], power: [], time: 0 };
  while (lab.state.temp > TO - 1) {
    const before = lab.state.temp;
    lab.advance(1);
    run.temp.push(before);
    run.power.push(lab.heatCapacity * (before - lab.state.temp));
  }
  const i = run.temp.findIndex((x) => x <= TO);
  const [a, b] = [run.temp[i - 1]!, run.temp[i]!];
  run.time = i - 1 + (a - TO) / (a - b);
  return run;
}
export const RUNS = { water: cool('water'), liquid: cool('liquid') };
export type Kind = keyof typeof RUNS;

/** The race on the film's clock: one speed for both, until the slower one arrives. */
const RACE = { from: 5.1, to: 9.1 };
export function state(kind: Kind, t: number) {
  const r = RUNS[kind];
  const s = Math.min(r.time, linear(t, RACE.from, RACE.to) * RUNS.water.time);
  const i = Math.min(r.temp.length - 2, Math.floor(s));
  const at = (v: number[]) => v[i]! + (v[i + 1]! - v[i]!) * (s - i);
  return {
    /** seconds on this run's stopwatch */
    s,
    temp: at(r.temp),
    /** heat given out per second, as a share of the flow at FROM */
    flow: at(r.power) / RUNS.water.power[0]!,
    there: s >= r.time,
  };
}
/** film time at which the liquid arrives */
export const LIQUID_THERE =
  RACE.from + ((RACE.to - RACE.from) * RUNS.liquid.time) / RUNS.water.time;

// ---------- apparatus ----------
const CLOSE = { from: 17.5, to: 18 };
/** half the distance between the two, m */
export const HALF = 0.05;
/** 0 = one calorimeter, 1 = the two runs side by side */
export const split = (t: number) => pulse(t, 2.5, 3.6, 18.05, 18.7);
/** the calorimeter's place now (outside bottom, centre) */
export function calAt(kind: Kind, t: number, out = new THREE.Vector3()): THREE.Vector3 {
  const u = away('calorimeter', t);
  out.lerpVectors(LAYOUT.calorimeter, TRAY.calorimeter, u);
  out.y += 0.09 * Math.sin(Math.PI * u);
  out.x += (kind === 'water' ? -1 : 1) * HALF * split(t);
  return out;
}

export function rig(t: number) {
  return {
    /** the front half opens, so that the contents show; empty again behind the closed wall */
    cut: pulse(t, 0.4, 1.2, CLOSE.from, CLOSE.to),
    level: t < CLOSE.to ? DEPTH : 0,
    stir: pulse(t, 0.4, 0.8, 16.8, 17.3) * 0.01 * (0.5 - 0.5 * Math.cos(t * 5)),
    /** the thermometers leave upwards before the equation comes */
    lift: 0.3 * ramp(t, 11.7, 12.4),
    thermo: 1 - ramp(t, 12.1, 12.4),
    threads: 1 - ramp(t, 17.9, 18.1),
    wind: pulse(t, 0, 0.3, 17, 17.6),
    /** the finish line across both thermometers */
    line: pulse(t, GUESS_AT, 5.4, 11.5, 11.8),
    levels: pulse(t, 3.3, 3.7, 4.6, 4.95),
    dark: pulse(t, 0.1, 1.2, 17.7, 19.2),
  };
}
/** Blade angle, rad: steady, then slowing to rest, where the blades stand as they started. */
export function blades(t: number): number {
  const slow = Math.min(1.5, Math.max(0, t - 17));
  const turns = Math.min(t, 17) + slow - (slow * slow) / 3;
  return (turns / 17.75) * 203 * (Math.PI / 3);
}

const LEAVE = { calorimeter: 0, stands: 0.2, fan: 0.1, beakers: 0.15 } as const;
/** 0 = in the film's place, 1 = where the practical starts */
export const away = (item: keyof typeof LEAVE, t: number) =>
  ramp(t, 18.1 + LEAVE[item], 19.2 + LEAVE[item]);

/** world height of the top of the thermometer's thread at a temperature */
export const threadY = (temp: number) =>
  THERMO_IN.y + THERMO_ZERO_Y + ((temp - SPEC.min) * SPEC.mmPerDegree) / 1000;

// ---------- camera ----------
const Y = LAYOUT.calorimeter.y;
const KEYS: CameraKey[] = [
  {
    t: 0,
    target: [0, Y + 0.08, -0.05],
    dir: [0.8, 0.35, 1],
    fit: { w: 0.24, h: 0.34 },
  },
  {
    t: 1.6,
    target: [0.005, Y + 0.055, 0],
    dir: [0.5, 0.25, 1],
    fit: { w: 0.13, h: 0.24 },
  },
  { t: 2.5, target: [0.005, Y + 0.06, 0], dir: [0.36, 0.22, 1], fit: { w: 0.135, h: 0.24 } },
  {
    t: 4,
    target: [0.004, Y + 0.13, 0],
    dir: [0.16, 0.2, 1],
    fit: { w: 0.215, h: 0.4 },
    l: { target: [0.004, Y + 0.1, 0], fit: { w: 0.215, h: 0.35 } },
  },
  {
    t: 9.3,
    target: [0.004, Y + 0.13, 0],
    dir: [-0.02, 0.16, 1],
    fit: { w: 0.205, h: 0.4 },
    l: { target: [0.004, Y + 0.1, 0], fit: { w: 0.205, h: 0.35 } },
  },
  {
    t: 11.8,
    target: [0.004, Y + 0.12, 0],
    dir: [-0.1, 0.16, 1],
    fit: { w: 0.2, h: 0.38 },
    l: { target: [0.004, Y + 0.095, 0], fit: { w: 0.2, h: 0.35 } },
  },
  {
    t: 13,
    target: [0.002, Y + 0.145, 0],
    dir: [0.02, 0.16, 1],
    fit: { w: 0.195, h: 0.3 },
    l: { target: [0.004, Y + 0.06, 0], fit: { w: 0.19, h: 0.26 } },
  },
  {
    t: 17.4,
    target: [0.002, Y + 0.145, 0],
    dir: [0.12, 0.18, 1],
    fit: { w: 0.195, h: 0.3 },
    l: { target: [0.004, Y + 0.06, 0], fit: { w: 0.19, h: 0.26 } },
  },
];

export const shotAt = flight(KEYS, CAMERA_PRESETS.setup, DURATION, FOV);
