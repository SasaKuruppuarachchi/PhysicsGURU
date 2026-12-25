/**
 * "What if?" tests for Experiment 28 (D94): the same ice and water twice, with one thing changed. The
 * numbers a student sees come from these runs; the 3D scene plays the changed lab. Pure TypeScript.
 */
import { dewPoint } from './environment';
import { computeL } from './iceCalc';
import { IceLab, type IceHidden } from './iceLab';
import { ICE_PARAMS as P } from './iceParams';
import { CALORIMETER_THERMOMETER } from './instruments';
import { S_COPPER_CALORIMETER, S_WATER } from './materials';
import { verdictOf } from './verdict';

export interface Setup {
  hidden: IceHidden;
  /** warm water in the calorimeter, kg, and its temperature when the first ice goes in, °C */
  water: number;
  start: number;
  /** each piece with the water on it, kg */
  piece: number;
  /** how much of that is water at 0 °C, not ice (1: no ice at all) */
  melted: number;
  /** pieces that go in together, and how many times */
  together: number;
  times: number;
}

const roomTemp = 29;
const humidity = 0.6;

export const NORMAL: Setup = {
  hidden: {
    roomTemp,
    humidity,
    dewPoint: dewPoint(roomTemp, humidity),
    calorimeterMass: 0.065,
    calorimeterS: S_COPPER_CALORIMETER,
    lossCoefficient: 0.4,
    latentHeat: P.latentHeat,
  },
  water: 0.1,
  start: 34,
  piece: 0.002,
  melted: 0,
  together: 1,
  times: 5,
};

/** One thing changed in each. */
export const CHANGES = {
  cold: { ...NORMAL, melted: 1 },
  /** the same mass each time, in eight bits */
  crushed: { ...NORMAL, piece: NORMAL.piece / 8, together: 8 },
  wet: { ...NORMAL, melted: 0.1 },
  room: { ...NORMAL, start: roomTemp },
  more: { ...NORMAL, together: 2 },
} satisfies Record<string, Setup>;
export type ChangeId = keyof typeof CHANGES;
export const CHANGE_IDS = Object.keys(CHANGES) as ChangeId[];

/** A new piece goes in this often, when the one before has melted, s. */
export const EVERY_S = 50;
/** How long the student watches after the first piece, s. */
export const WATCH_S = 360;
/** The lowest reading is looked for until a minute after the last piece went in, s. */
const readUntil = (s: Setup) => (s.times - 1) * EVERY_S + 60;

/** The warm water is weighed in; the first piece is over it. */
export function readyLab(s: Setup): IceLab {
  const ice = s.piece * (1 - s.melted);
  const lab = new IceLab({
    seed: 28,
    hidden: s.hidden,
    pieces: { mass: ice, wetShare: ice > 0 ? s.melted / (1 - s.melted) : 0 },
  });
  lab.state.jugTemp = s.start;
  lab.pourWater(s.water);
  return lab;
}

/** Put the pieces of one turn in (or the same mass of water at 0 °C). */
export function putIn(lab: IceLab, s: Setup): void {
  for (let i = 0; i < s.together; i++)
    if (s.melted === 1) lab.addColdWater(s.piece);
    else lab.addPiece({ blotted: s.melted === 0, releaseHeight: 0 });
}

export interface Outcome {
  curve: { t: number; theta: number }[];
  /** the lowest temperature, θ₂, °C */
  low: number;
  lowT: number;
  /** what the student would work out from this run, J/kg */
  L: number;
}

/** Runs from `turn` turns already in to the end of the watch, with somebody stirring all the time. */
export function runToEnd(lab: IceLab, s: Setup, turn = 0, each?: () => void): void {
  while (lab.state.t < WATCH_S) {
    if (turn < s.times && lab.state.t >= turn * EVERY_S - 1e-9) {
      putIn(lab, s);
      turn++;
    }
    if (lab.state.t - lab.state.lastStirT >= 1) lab.stir();
    each?.();
    lab.step();
  }
}

export function runSetup(s: Setup): Outcome {
  const lab = readyLab(s);
  const curve = [{ t: 0, theta: s.start }];
  let low = curve[0]!;
  runToEnd(lab, s, 0, () => {
    const at = { t: lab.state.t, theta: lab.state.waterTemp };
    if (at.t >= curve.length * 4) curve.push(at);
    if (at.theta < low.theta && at.t <= readUntil(s)) low = at;
  });
  const m1 = s.hidden.calorimeterMass * 1000;
  const m2 = m1 + s.water * 1000;
  const { L } = computeL(
    { m1, m2, m3: lab.massTotal * 1000, theta1: s.start, theta2: low.theta },
    { Sw: S_WATER, Sc: S_COPPER_CALORIMETER },
  );
  return { curve, low: low.theta, lowT: low.t, L };
}

/** Each reading may be one division (0.1 °C) out, so a difference must be more than two to count. */
export const CLEAR = 2 * CALORIMETER_THERMOMETER.division;
export const compare = (changed: number, usual: number) => verdictOf(changed, usual, CLEAR);

/** How high the heat that melts some ice could lift the same ice, km: h = L/g. */
export const LIFT_KM = P.latentHeat / 9.81 / 1000;
