/**
 * "What if?" tests for Experiment 30 (D94): the same air and water twice, with one thing changed.
 * The numbers a student sees come from these runs; the 3D scene plays the changed lab with the same
 * `script`. Pure TypeScript.
 */
import { computeRH } from './dewCalc';
import { DewLab } from './dewLab';
import { DEW_PARAMS } from './dewParams';
import { DEW_SETTLE_S, DEW_THERMOMETER } from './dewProcedure';
import { svp, svpInverse } from './vapour';
import { verdictOf } from './verdict';

export interface Setup {
  /** °C */
  room: number;
  /** pressure of the water vapour in the room's air, kPa */
  vapour: number;
  /** water, share of the calorimeter's height */
  fill: number;
  /** ice pieces put in at a time */
  pieces: number;
  /** the student breathes on the wall when the water is this cold, °C */
  breathAt: number | null;
}

const ROOM = 29;
/** relative humidity of the usual day, and of the one after rain */
export const USUAL_RH = 0.7;
export const RAIN_RH = 0.85;
export const HOT_ROOM = 33;
/** water from the tap, °C */
export const START = 28;

export const NORMAL: Setup = {
  room: ROOM,
  vapour: USUAL_RH * svp(ROOM),
  fill: 2 / 3,
  pieces: 1,
  breathAt: null,
};

/** One thing changed in each. */
export const CHANGES = {
  rain: { ...NORMAL, vapour: RAIN_RH * svp(ROOM) },
  hot: { ...NORMAL, room: HOT_ROOM },
  breath: { ...NORMAL, breathAt: 26 },
  fast: { ...NORMAL, pieces: 8 },
  water: { ...NORMAL, fill: 0.9 },
} satisfies Record<string, Setup>;
export type ChangeId = keyof typeof CHANGES;
export const CHANGE_IDS = Object.keys(CHANGES) as ChangeId[];

/** The student watches at most this long, s of lab time. */
export const WATCH_S = 600;

/** Water in the calorimeter, the fan off, the ice still in its bowl. */
export function readyLab(s: Setup): DewLab {
  const lab = new DewLab({ seed: 30 });
  Object.assign(lab.hidden, {
    roomStart: s.room,
    roomDrift: 0,
    vapourPressure: s.vapour,
    dewPoint: svpInverse(s.vapour),
    humidity: s.vapour / svp(s.room),
    tapTemp: START,
    calorimeterMass: 0.065,
    lossCoefficient: 0.4,
  });
  lab.setFan(false);
  // the glass sheet is what keeps the breath away
  lab.setScreen(s.breathAt === null);
  lab.pourWater(lab.waterMassForShare(s.fill));
  lab.state.waterTemp = START;
  lab.state.wallTemp = START;
  return lab;
}

/** The wall looks dull beside the dry one, from dew or from breath. */
export const dull = (lab: DewLab): boolean => lab.visibleFilm >= DEW_PARAMS.filmVisible;

/** What the hands do, asked before every step: stir, and ice until the wall turns dull. */
export function script(s: Setup): (lab: DewLab) => void {
  let meltedAt = -DEW_SETTLE_S;
  let melting = false;
  let seen = false;
  let breathed = false;
  return (lab) => {
    const st = lab.state;
    if (st.t - st.lastStirT >= 1) lab.stir();
    if (dull(lab)) seen = true;
    if (s.breathAt !== null && !breathed && st.waterTemp <= s.breathAt) {
      breathed = true;
      lab.breathe();
    }
    if (st.pieces.length > 0) melting = true;
    else if (melting) {
      melting = false;
      meltedAt = st.t;
    }
    if (!seen && !melting && st.t - meltedAt >= DEW_SETTLE_S) {
      for (let i = 0; i < s.pieces; i++) lab.addPiece();
      melting = true;
    }
  };
}

export interface Outcome {
  curve: { t: number; theta: number }[];
  /** the water when the wall turned dull (T₂) and when it shone again (T₁), °C, and when, s */
  T2: number;
  t2: number;
  T1: number;
  t1: number;
  /** what the student would work out from T₁, T₂ and the room, % */
  RH: number;
}

export function runSetup(s: Setup): Outcome {
  const lab = readyLab(s);
  const act = script(s);
  const st = lab.state;
  const curve = [{ t: 0, theta: st.waterTemp }];
  let T2 = Number.NaN;
  let t2 = Number.NaN;
  while (st.t < 3600) {
    act(lab);
    lab.step();
    if (st.t >= 5 * curve.length - 1e-9 && st.t <= WATCH_S + 1e-9)
      curve.push({ t: st.t, theta: st.waterTemp });
    if (Number.isNaN(T2)) {
      if (dull(lab)) {
        T2 = st.waterTemp;
        t2 = st.t;
      }
    } else if (!dull(lab)) break;
  }
  const T1 = st.waterTemp;
  const { RH } = computeRH({ T1, T2, theta1: s.room, theta2: s.room });
  return { curve, T2, t2, T1, t1: st.t, RH };
}

/** Each reading may be one division (0.5 °C) out, so a difference must be more than two to count. */
export const CLEAR = 2 * DEW_THERMOMETER.division;
export const compare = (changed: number, usual: number) => verdictOf(changed, usual, CLEAR);
