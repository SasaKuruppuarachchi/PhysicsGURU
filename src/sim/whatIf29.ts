/**
 * "What if?" tests for Experiment 29 (D94): the same lab twice, with one thing changed. The numbers
 * a student sees come from these runs; the 3D scene plays the changed lab with the same `act`.
 * Pure TypeScript.
 */
import { CALORIMETER_THERMOMETER } from './instruments';
import { computeSteamL } from './steamCalc';
import { GEN_PARAMS, type GenFlame } from './steamGenerator';
import { SteamLab } from './steamLab';
import { STEAM_PARAMS } from './steamParams';
import { STEAM_CONSTANTS } from './steamProcedure';
import { verdictOf } from './verdict';

export interface Setup {
  flame: GenFlame;
  /** the tube and the trap are hot before the jet goes down */
  tubeHot: boolean;
  /** what comes out of the jet at 100 °C */
  from: 'steam' | 'boilingWater';
  /** water at the start, °C */
  theta1: number;
  /** the water stands this far below the rim, m */
  gap: number;
  /** the jet's tip this far above the water, m */
  jet: number;
}

/** °C: half-way between the usual start and the usual end, as the sheet asks */
export const ROOM = 29;

export const NORMAL: Setup = {
  flame: 'gentle',
  tubeHot: true,
  from: 'steam',
  theta1: 24,
  gap: 0.0125,
  jet: 0.003,
};

/** One thing changed in each. */
export const CHANGES = {
  boiling: { ...NORMAL, from: 'boilingWater' },
  strong: { ...NORMAL, flame: 'high' },
  high: { ...NORMAL, jet: 0.02 },
  early: { ...NORMAL, tubeHot: false },
  warm: { ...NORMAL, theta1: ROOM },
  less: { ...NORMAL, gap: 0.03 },
} satisfies Record<string, Setup>;
export type ChangeId = keyof typeof CHANGES;
export const CHANGE_IDS = Object.keys(CHANGES) as ChangeId[];

/** The jet is over the water for this long, and the student watches for this long, s of lab time. */
export const STEAM_S = 60;
export const WATCH_S = 100;
const STIR_EVERY = 2;
const WIPE_EVERY = 8;

/** Just before the jet goes down: cool water in the jacket, steam flowing. */
export function readyLab(s: Setup): SteamLab {
  const lab = new SteamLab({ seed: 29 });
  Object.assign(lab.hidden, {
    roomTemp: ROOM,
    humidity: 0.55,
    dewPoint: 19,
    calorimeterMass: 0.047,
    lossCoefficient: 0.32,
    // water at 100 °C brings the heat of its cooling only
    latentHeat: s.from === 'steam' ? STEAM_PARAMS.latentHeat : 0,
  });
  const rate = GEN_PARAMS.rateGs[s.flame];
  Object.assign(lab.state.gen, {
    temp: GEN_PARAMS.boilC,
    flame: s.flame,
    rate,
    warm: s.tubeHot ? 1 : 0,
    head: GEN_PARAMS.headAtGentle * (rate / GEN_PARAMS.rateGs.gentle) ** 2,
  });
  lab.setPlace('jacket');
  Object.assign(lab.state, {
    waterMass: lab.waterMassForGap(s.gap),
    waterTemp: s.theta1,
    thermo: s.theta1,
  });
  return lab;
}

/** What the hands do, asked before every step: jet down, stir, wipe, jet up. */
export function act(lab: SteamLab, s: Setup): void {
  const { t, lastStirT, lastWipeT, jet } = lab.state;
  if (t < STEAM_S) {
    if (jet !== s.jet) lab.setJet(s.jet);
    if (t - lastWipeT >= WIPE_EVERY) lab.wipe();
  } else if (jet !== STEAM_PARAMS.jetStart) lab.setJet(STEAM_PARAMS.jetStart);
  if (t - lastStirT >= STIR_EVERY) lab.stir();
}

export interface Outcome {
  curve: { t: number; theta: number }[];
  /** the highest reading, θ₂, °C, and when */
  peak: number;
  peakT: number;
  /** steam condensed, m₃ − m₂, g */
  steam: number;
  /** what the student would work out from this run, J kg⁻¹ */
  L: number;
}

export function runSetup(s: Setup): Outcome {
  const lab = readyLab(s);
  const m1 = lab.massEmptyCalorimeter * 1000;
  const m2 = lab.massTotal * 1000;
  const curve = [{ t: 0, theta: lab.state.thermo }];
  while (lab.state.t < WATCH_S) {
    act(lab, s);
    lab.step();
    if (lab.state.t >= curve.length - 1e-9) curve.push({ t: lab.state.t, theta: lab.state.thermo });
  }
  let top = curve[0]!;
  for (const p of curve) if (p.theta > top.theta) top = p;
  const m3 = lab.massTotal * 1000;
  const r = computeSteamL({ m1, m2, m3, theta1: s.theta1, theta2: top.theta }, STEAM_CONSTANTS);
  return { curve, peak: top.theta, peakT: top.t, steam: r.steamMass, L: r.L };
}

/** Each reading may be one division (0.1 °C) out, so a difference must be more than two to count. */
export const CLEAR = 2 * CALORIMETER_THERMOMETER.division;
export const compare = (changed: number, usual: number) => verdictOf(changed, usual, CLEAR);
