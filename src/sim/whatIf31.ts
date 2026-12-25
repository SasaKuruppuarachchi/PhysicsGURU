/**
 * "What if?" tests for Experiment 31 (D94): the same rod, steam and water twice, with one thing
 * changed. The numbers a student sees come from these runs; the 3D scene plays the changed lab.
 * Pure TypeScript.
 */
import { S_WATER } from './materials';
import { computeSearleK } from './searleCalc';
import { SearleLab } from './searleLab';
import { GEN_PARAMS, type GenFlame } from './steamGenerator';
import { STEAM_THERMOMETER } from './instruments';
import { verdictOf } from './verdict';

/** W m⁻¹ K⁻¹ [OpenStax College Physics 2e, table 14.3: stainless steel 14] */
export const K_STAINLESS = 14;
export const K_COPPER = 385;

export interface Setup {
  /** the rod's thermal conductivity, W m⁻¹ K⁻¹ */
  k: number;
  /** the rod's diameter, m */
  diameter: number;
  /** the tank's level over the inlet, m: it sets the flow */
  head: number;
  flame: GenFlame;
  mercury: boolean;
}

export const NORMAL: Setup = {
  k: K_COPPER,
  diameter: 0.0375,
  head: 0.02,
  flame: 'gentle',
  mercury: true,
};

/** One thing changed in each. */
export const CHANGES = {
  steel: { ...NORMAL, k: K_STAINLESS },
  flow: { ...NORMAL, head: 0.06 },
  flame: { ...NORMAL, flame: 'high' },
  thin: { ...NORMAL, diameter: 0.025 },
  mercury: { ...NORMAL, mercury: false },
} satisfies Record<string, Setup>;
export type ChangeId = keyof typeof CHANGES;
export const CHANGE_IDS = Object.keys(CHANGES) as ChangeId[];

const ROOM = 29;
/** water from the tap: θ₄, °C */
export const TAP = 27.5;
/** The student watches for this long after the steam comes, s of lab time. */
export const WATCH_S = 2400;
/** a coarser rod and step than the practical's, so that a phone gets 40 minutes at once (the test
 * checks that the readings are the same) */
const GRID = { nodes: 21, dt: 0.1 };

/** Everything set up and the water running; the steam is just about to reach the cold chamber. */
export function readyLab(s: Setup, grid: { nodes?: number; dt?: number } = GRID): SearleLab {
  const lab = new SearleLab({ seed: 31, ...grid });
  Object.assign(lab.hidden, {
    roomTemp: ROOM,
    conductivity: s.k,
    diameter: s.diameter,
    diameters: [s.diameter, s.diameter, s.diameter, s.diameter],
  });
  const st = lab.state;
  st.tapTemp = TAP;
  st.chamberT = ROOM;
  st.rod.fill(ROOM);
  Object.assign(st.thermo, { t1: ROOM, t2: ROOM, t3: TAP, t4: TAP });
  Object.assign(st.gen, {
    temp: GEN_PARAMS.boilC,
    flame: s.flame,
    rate: GEN_PARAMS.rateGs.gentle,
    warm: 1,
    head: GEN_PARAMS.headAtGentle,
  });
  lab.setMercury(s.mercury);
  lab.setWater(true);
  lab.setHead(s.head);
  return lab;
}

export interface Outcome {
  /** the water that leaves the coil, θ₃ */
  curve: { t: number; theta: number }[];
  /** the four readings at the end, °C */
  t1: number;
  t2: number;
  t3: number;
  t4: number;
  steady: boolean;
  /** what the student would work out from them, W m⁻¹ K⁻¹ */
  k: number;
}

export function runSetup(s: Setup, grid?: { nodes?: number; dt?: number }): Outcome {
  const lab = readyLab(s, grid);
  const st = lab.state;
  const curve = [{ t: 0, theta: st.thermo.t3 }];
  while (st.t < WATCH_S) {
    lab.advance(30);
    curve.push({ t: st.t, theta: st.thermo.t3 });
  }
  const { t1, t2, t3, t4 } = st.thermo;
  const { k } = computeSearleK(
    { m1: 0, m2: st.flow * 1000 * 120, t: 120, theta1: t1, theta2: t2, theta3: t3, theta4: t4 },
    s.diameter * 1000,
    lab.hidden.holeSpacing * 1000,
    S_WATER,
  );
  return { curve, t1, t2, t3, t4, steady: lab.steady, k };
}

/** A careful reading is to the nearest division (0.5 °C), so each may be half of one out: two
 * readings that differ by more than one division are different. */
export const CLEAR = STEAM_THERMOMETER.division;
export const compare = (changed: number, usual: number) => verdictOf(changed, usual, CLEAR);
