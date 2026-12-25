/**
 * "What if?" tests for Experiment 26 (D94): the same lab twice, with one thing changed. The numbers
 * a student sees come from these runs; the 3D scene plays the changed lab with the same steps.
 * Pure TypeScript.
 */
import { computeS, correctedFinal, fitLine } from './calc';
import { CALORIMETER_THERMOMETER } from './instruments';
import { MATERIALS, S_COPPER_CALORIMETER, S_WATER } from './materials';
import { MixturesLab, type Hidden } from './mixturesLab';
import { steamTemperature } from './environment';
import { verdictOf } from './verdict';

/** Nuwara Eliya, about 1870 m above the sea. */
export const HILLS_M = 1870;

export interface Setup {
  hidden: Hidden;
  /** kg */
  water: number;
  /** how long the sample takes to fall in, s */
  fall: number;
  stirred: boolean;
}

export const NORMAL: Setup = {
  hidden: {
    material: 'copper',
    S: MATERIALS.copper.S,
    sampleMass: 0.2,
    calorimeterMass: 0.06,
    calorimeterS: S_COPPER_CALORIMETER,
    roomTemp: 29,
    steamTemp: steamTemperature(0),
    tauHeater: 70,
    tauMix: MATERIALS.copper.tauMix,
    lossCoefficient: 0.4,
    initialWaterTemp: 27.5,
  },
  water: 0.12,
  fall: 1,
  stirred: true,
};

const metal = (material: 'aluminium' | 'brass'): Setup => ({
  ...NORMAL,
  hidden: {
    ...NORMAL.hidden,
    material,
    S: MATERIALS[material].S,
    tauMix: MATERIALS[material].tauMix,
  },
});

/** One thing changed in each. */
export const CHANGES = {
  aluminium: metal('aluminium'),
  water: { ...NORMAL, water: NORMAL.water * 1.5 },
  hills: { ...NORMAL, hidden: { ...NORMAL.hidden, steamTemp: steamTemperature(HILLS_M) } },
  slow: { ...NORMAL, fall: 20 },
  still: { ...NORMAL, stirred: false },
  brass: metal('brass'),
} satisfies Record<string, Setup>;
export type ChangeId = keyof typeof CHANGES;
export const CHANGE_IDS = Object.keys(CHANGES) as ChangeId[];

/** How long the student watches after the sample is in, s of lab time. */
export const WATCH_S = 180;

/** Just before the sample falls: at steam temperature, with the water weighed in. */
export function readyLab(s: Setup): MixturesLab {
  const lab = new MixturesLab({ seed: 26, hidden: s.hidden });
  Object.assign(lab.state, {
    burnerOn: true,
    heaterWaterTemp: s.hidden.steamTemp,
    sampleTemp: s.hidden.steamTemp,
    sampleThermoTemp: s.hidden.steamTemp,
  });
  lab.pourWater(s.water);
  return lab;
}

export interface Point {
  /** s since the sample was let go */
  t: number;
  theta: number;
}
export interface Outcome {
  curve: Point[];
  /** the highest reading: the final temperature, °C */
  peak: number;
  peakT: number;
  /** what the student would work out from this run, with the sheet's cooling correction, J kg⁻¹ K⁻¹ */
  S: number;
}

export function runSetup(s: Setup): Outcome {
  const lab = readyLab(s);
  const start = lab.state.waterTemp;
  const steam = lab.state.sampleThermoTemp;
  lab.transfer(s.fall);
  const curve: Point[] = [{ t: 0, theta: start }];
  const t0 = lab.state.t;
  let next = 0;
  while (lab.state.t - t0 < WATCH_S) {
    if (lab.state.t - t0 >= next - 1e-9) {
      curve.push({ t: lab.state.t, theta: lab.state.waterTemp });
      next += 1;
    }
    if (s.stirred) lab.stir();
    lab.step();
  }
  let top = curve[0]!;
  for (const p of curve) if (p.theta > top.theta) top = p;
  const m1 = s.hidden.calorimeterMass * 1000;
  const m2 = m1 + s.water * 1000;
  const m3 = m2 + s.hidden.sampleMass * 1000;
  // the cooling line, back to t = 0; none if it was still warming at the end
  const line = fitLine(curve.filter((p) => p.t > top.t + 20));
  const thetaM = line ? correctedFinal(top.theta, line.intercept) : top.theta;
  const found = computeS({ m1, m2, m3, thetaR: start, thetaS: steam }, thetaM, {
    Sw: S_WATER,
    Sc: S_COPPER_CALORIMETER,
  });
  return { curve, peak: top.theta, peakT: top.t, S: found.S };
}

/** Each reading may be one division (0.1 °C) out, so a difference must be more than two to count. */
export const CLEAR = 2 * CALORIMETER_THERMOMETER.division;
export const compare = (changed: number, usual: number) => verdictOf(changed, usual, CLEAR);
