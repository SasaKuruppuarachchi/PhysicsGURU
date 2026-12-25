/**
 * "What if?" tests for Experiment 25 (D94): the same gas and bath twice, with one thing changed. The
 * numbers a student sees come from these runs; the 3D scene plays the changed lab. Pure TypeScript.
 */
import { gammaFromPoints } from './gasCalc';
import { GasLab, type GasHidden } from './gasLab';
import { GAS_PARAMS as P, IDEAL_GAMMA } from './gasParams';
import { verdictOf } from './verdict';

/** The atmosphere at Nuwara Eliya, about 1870 m above the sea, mmHg (the standard atmosphere). */
export const HILLS_MMHG = 606;

export interface Setup {
  hidden: GasHidden;
  /** the open limb is moved so that the mercury in C stays at P */
  levelled: boolean;
}

export const NORMAL: Setup = {
  hidden: { room: 28, atmosphere: 756, bulbCm3: 60, deadCm3: 0.45, sealedAboveMm: 85 },
  levelled: true,
};
const gas = (h: Partial<GasHidden>): Setup => ({ ...NORMAL, hidden: { ...NORMAL.hidden, ...h } });
const sealed = NORMAL.hidden.atmosphere + NORMAL.hidden.sealedAboveMm;

/** One thing changed in each. */
export const CHANGES = {
  /** a quarter as much air again */
  more: gas({ sealedAboveMm: Math.round(sealed * 1.25) - NORMAL.hidden.atmosphere }),
  bigger: gas({ bulbCm3: NORMAL.hidden.bulbCm3 * 2 }),
  /** the same sealed bulb, carried up: M stands higher above C under the thinner air */
  hills: gas({ atmosphere: HILLS_MMHG, sealedAboveMm: sealed - HILLS_MMHG }),
  untouched: { ...NORMAL, levelled: false },
  /** half the bulb is out of the water, in the air of the room (taken to stay at room temperature) */
  half: gas({
    bulbCm3: NORMAL.hidden.bulbCm3 / 2,
    deadCm3: NORMAL.hidden.deadCm3 + NORMAL.hidden.bulbCm3 / 2,
  }),
  wet: gas({ wet: true }),
} satisfies Record<string, Setup>;
export type ChangeId = keyof typeof CHANGES;
export const CHANGE_IDS = Object.keys(CHANGES) as ChangeId[];

/** The gas is watched from here to here, °C; h is compared at the top. */
export const FROM_C = P.targets[0];
export const TO_C = P.targets[P.targets.length - 1]!;

export function newLab(s: Setup): GasLab {
  return new GasLab({ seed: 25, hidden: s.hidden });
}

/**
 * One step of a careful helper: heats and stirs, turns the flame down just above the top
 * temperature, and keeps the mercury at P (unless the test is that nobody does).
 */
export function tend(lab: GasLab, s: Setup): void {
  lab.setFlame(lab.bath.water < TO_C + 0.3 ? 'high' : 'hold');
  if (lab.bath.stirUntil - lab.state.t < 1) lab.stir();
  if (s.levelled) lab.setLimb(lab.limbForMark());
}

/** The gas has caught up with the water at the top temperature. */
export const arrived = (lab: GasLab): boolean => lab.gasTemp >= TO_C;

/** The lab with the gas at the first temperature and the mercury at P. */
export function readyLab(s: Setup): GasLab {
  const lab = newLab(s);
  while (lab.gasTemp < FROM_C) {
    tend(lab, NORMAL);
    lab.step();
  }
  tend(lab, NORMAL);
  return lab;
}

export interface Outcome {
  /** h against the temperature of the gas (what the thermometer shows after the wait) */
  curve: { theta: number; h: number }[];
  /** h at the top temperature, mm */
  h: number;
  /** γV from the line through the six readings, °C⁻¹ */
  gamma: number;
}

export function runSetup(s: Setup): Outcome {
  const lab = readyLab(s);
  const curve = [{ theta: lab.gasTemp, h: lab.levelDifference() }];
  const readings: { x: number; y: number }[] = [];
  const read = (): void => {
    const at = { theta: lab.gasTemp, h: lab.levelDifference() };
    if (at.theta >= curve[curve.length - 1]!.theta + 1 || arrived(lab)) curve.push(at);
    const next = P.targets[readings.length];
    if (next !== undefined && at.theta >= next) readings.push({ x: at.theta, y: at.h });
  };
  read();
  while (!arrived(lab)) {
    tend(lab, s);
    lab.advance(1);
    read();
  }
  return {
    curve,
    h: curve[curve.length - 1]!.h,
    gamma: gammaFromPoints(readings, s.hidden.atmosphere)!.gamma,
  };
}

/** M and P may each be read one division (1 mm) out, so a difference must be more than two. */
export const CLEAR = 2 * P.ruleDivision;
export const compare = (changed: number, usual: number) => verdictOf(changed, usual, CLEAR);

/** The law of the practical for an ideal gas: its pressure at θ °C from the one at 0 °C. */
export const atConstantVolume = (p0: number, theta: number): number =>
  p0 * (1 + IDEAL_GAMMA * theta);
/** Where that pressure is zero, °C. */
export const ZERO_C = -1 / IDEAL_GAMMA;
