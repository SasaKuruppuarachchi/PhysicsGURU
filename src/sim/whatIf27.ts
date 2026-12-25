/**
 * "What if?" tests for Experiment 27 (D94): the same cooling twice, with one thing changed. The
 * numbers a student sees come from these runs; the 3D scene plays the changed lab. Pure TypeScript.
 */
import { curveAt, liquidSpecificHeat, type CoolPoint } from './coolCalc';
import { CoolLab, type CoolHidden, type Contents } from './coolLab';
import { COOL_PARAMS as P } from './coolParams';
import { COOLING_THERMOMETER } from './instruments';
import { S_WATER } from './materials';
import { verdictOf } from './verdict';

export interface Setup {
  hidden: CoolHidden;
  /** what cools after the water; the curve and the temperature are this one's */
  second: Exclude<Contents, 'none'>;
  /** depth of the second one, share of the water's */
  share: number;
  /** for both */
  fan: number;
  lid: boolean;
  stirred: boolean;
}

export const NORMAL: Setup = {
  hidden: {
    roomStart: 29,
    roomDrift: 0,
    calorimeterMass: 0.065,
    liquidS: 2000,
    markDepth: P.height - 0.0125,
    pourTemp: { water: 82, liquid: 82 },
  },
  second: 'liquid',
  share: 1,
  fan: 2,
  lid: true,
  stirred: true,
};

/** One thing changed in each. */
export const CHANGES = {
  water: { ...NORMAL, second: 'water' },
  fan: { ...NORMAL, fan: 3 },
  half: { ...NORMAL, share: 0.5 },
  black: { ...NORMAL, hidden: { ...NORMAL.hidden, emissivity: 0.95 } },
  lid: { ...NORMAL, lid: false },
  still: { ...NORMAL, stirred: false },
} satisfies Record<string, Setup>;
export type ChangeId = keyof typeof CHANGES;
export const CHANGE_IDS = Object.keys(CHANGES) as ChangeId[];

/** The clock starts here, °C. */
export const START_C = 75;
/** The temperature is compared after this long, s. */
export const AT_S = 300;
/** How long the student watches, s. */
export const WATCH_S = 480;

/** Poured in and cooled to START_C, with the fan, the lid and the stirrer as the test wants. */
export function readyLab(s: Setup, contents = s.second): CoolLab {
  const lab = new CoolLab({ seed: 27, hidden: s.hidden });
  lab.pour(contents, s.hidden.markDepth * (contents === s.second ? s.share : 1));
  lab.setFan(s.fan);
  lab.setLid(s.lid);
  lab.setStirring(s.stirred);
  while (lab.thermometerTemp > START_C) lab.step();
  return lab;
}

/** What the thermometer shows every 5 s, to the end of the watch or to `until` °C. */
function cool(lab: CoolLab, until?: number): CoolPoint[] {
  const pts = [{ t: 0, temp: lab.thermometerTemp }];
  const more = () =>
    until === undefined ? pts.length <= WATCH_S / 5 : pts[pts.length - 1]!.temp > until;
  while (more()) {
    lab.advance(5);
    pts.push({ t: pts.length * 5, temp: lab.thermometerTemp });
  }
  return pts;
}

export interface Outcome {
  curve: CoolPoint[];
  /** the thermometer after AT_S, °C */
  temp: number;
  /** the S of the second liquid from the tangents to both curves, J kg⁻¹ K⁻¹ */
  S: number;
}

/** where the two tangents are drawn, °C */
const TANGENT_C = 50;

export function runSetup(s: Setup): Outcome {
  const water = readyLab(s, 'water');
  const m1 = water.massTotal;
  const w = cool(water, TANGENT_C - 8);
  const lab = readyLab(s);
  const m2 = lab.massTotal;
  const curve = cool(lab);
  const slope = (pts: CoolPoint[]) => curveAt(pts, TANGENT_C, { room: s.hidden.roomStart })!.slope;
  // the time to fall by the same number of degrees is in inverse proportion to the gradient
  const S = liquidSpecificHeat(
    { m: s.hidden.calorimeterMass, m1, m2 },
    1 / -slope(w),
    1 / -slope(curve),
    P.calorimeterS,
    S_WATER,
  )!;
  return { curve, temp: curve[AT_S / 5]!.temp, S };
}

/** Each reading may be one division (0.2 °C) out, so a difference must be more than two to count. */
export const CLEAR = 2 * COOLING_THERMOMETER.division;
export const compare = (changed: number, usual: number) => verdictOf(changed, usual, CLEAR);

/** How much hotter than the room the usual oil is, every STEP_MIN minutes, °C. */
export const STEP_MIN = 2;
export function aboveRoom(): { min: number; above: number }[] {
  const { curve } = runSetup(NORMAL);
  return [0, 1, 2, 3, 4].map((i) => {
    const at = curve[(i * STEP_MIN * 60) / 5]!;
    return { min: i * STEP_MIN, above: at.temp - NORMAL.hidden.roomStart };
  });
}
