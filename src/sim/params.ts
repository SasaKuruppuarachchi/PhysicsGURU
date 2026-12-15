/**
 * Model parameters for the method-of-mixtures lab. Every value is labelled:
 *  [brief]     given in the Phase 0 brief / lab sheet
 *  [textbook]  standard physical value
 *  [estimated] chosen to give realistic classroom behaviour; tune with the teacher
 */

export const DT = 0.05; // [brief] fixed simulation step, s

export const PARAMS = {
  /** Room temperature mean and spread, °C [brief: 29 °C with small variation] */
  roomTemp: { mean: 29, spread: 1.0 },
  /** Tap water starts this much below room temperature, °C [estimated] */
  waterBelowRoom: [1.0, 2.5] as const,

  /** Heater water heating rate once the burner is lit, °C/s [estimated: ~4 min from 29 °C to boiling] */
  heaterRate: 0.3,
  /** Heater water cooling time constant with the burner off, s [estimated] */
  heaterCoolTau: 1500,
  /** Sample-thermometer bulb time constant, s [estimated]. The bulb sits among the pieces and in
   * the steam-heated tube, so it reads between the tube (steam) and the bulk of the pieces. */
  thermoTau: 8,
  thermoSteamWeight: 0.5,
  /** Sample counts as steady when its bulk is within this of the steam temperature, °C [estimated] */
  steadyTolerance: 1.0,

  /** Heat lost by the sample per second of transfer through the chute, °C/s [brief: 3 s ≈ 1–2 °C;
   * here 3 s + 0.4 s fall ≈ 1.2 °C] */
  transferLossRate: 0.35,
  /** Extra fall time through the chute, s [estimated] */
  chuteFallTime: 0.4,
  /** Transfers longer than this → `slow_transfer`, s [estimated] */
  slowTransferS: 3,
  /** Transfers shorter than this risk a splash, s [estimated] */
  splashBelowS: 0.8,
  splashMaxProbability: 0.9,
  /** Mass of water splashed out, kg [estimated] */
  splashMass: [0.001, 0.004] as const,

  /** Calorimeter + water → room heat-loss coefficient, W/K [estimated so θ falls ~0.5–1.5 °C in
   * 4–5 min after the peak, brief] */
  lossCoefficient: [0.33, 0.48] as const,
  /** Evaporation: P = e·(θ − T_room + offset), W [estimated]. Lid reduces it ~8×. */
  evapLidOn: 0.03,
  evapLidOff: 0.25,
  evapOffset: 4,
  /** Unstirred mixing is this many times slower than stirred [estimated] */
  stillMixFactor: 6,
  /** Stirring effect decays with this time constant after the last stir, s [estimated] */
  stirDecayTau: 8,
  /** No stirring for longer than this during the rise → `poor_stirring`, s [brief] */
  poorStirringGap: 30,
  /** Radiant heat reaching the calorimeter from the burner if the asbestos screen is missing, W [estimated] */
  radiantNoScreen: 1.6,

  /** Calorimeter (copper) mass range, kg [brief: 50–80 g] */
  calorimeterMass: [0.05, 0.08] as const,
  /** Calorimeter inner diameter and inner height, m [estimated, typical school calorimeter] */
  calorimeterInnerDiameter: 0.062,
  calorimeterInnerHeight: 0.075,
  /** Target water level below the rim once the sample is in, m [brief: 1–1.5 cm] */
  targetGapBelowRim: [0.01, 0.015] as const,
  /** Water spills (on transfer or stirring) if the level comes closer than this to the rim, m [estimated] */
  spillGap: 0.003,
  /** Level closer than this to the rim → `overfill` (it may spill while stirring), m [estimated] */
  overfillGap: 0.005,
  /** Level more than this below the rim → `underfill` (calorimeter wall not at water temperature), m [estimated] */
  underfillGap: 0.025,

  /** Stopwatch must start within this of the stopper opening, s [estimated] */
  lateStopwatchS: 1.0,
  /** Viewing angle above which a reading gets a parallax tag, degrees [estimated] */
  parallaxTagDeg: 8,
} as const;
