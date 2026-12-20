/**
 * Parameters of sheet 32 (internal resistance and emf of a dry cell from its V–I line). Each
 * value is labelled: [sheet] from the teacher's lab sheet, [textbook] from standard data,
 * [estimated] chosen to behave like a school bench (to be checked with the teacher, Q23).
 */
export const VI_PARAMS = {
  /** a dry cell's emf, V [textbook: 1.5–1.6 V for a fresh zinc–carbon cell] */
  cellE: [1.5, 1.6] as const,
  /** its internal resistance, Ω [estimated: a school cell that has been used a while] */
  cellR: [0.5, 1.5] as const,
  /** the fixed resistor, Ω [sheet: R₁ = 10 Ω; taken as exact] */
  R1: 10,
  /** the rheostat's coil end to end, Ω [sheet: 0–100 Ω] */
  rheostatMax: 100,
  /** the slider's contact, Ω [estimated] */
  contactOhms: 0.03,
  /** a closed tap key, Ω [estimated] */
  keyOhms: 0.02,
  /** the meters [sheet: "ideal" (පරිපූර්ණ) ammeter and voltmeter] */
  ammeterOhms: 0.001,
  voltmeterOhms: 1e7,
  /** the emf falls while the cell delivers current (polarisation), V per (A·s) [estimated] */
  polarisation: 0.01,
  /** and recovers with this time constant while the key is open, s [estimated] */
  recoveryTau: 60,
  /** the emf never falls below this share of its start [estimated] */
  minEShare: 0.8,
  /** the cell warms while it delivers current and r rises, Ω per (A²·s) [estimated; sheet: "the
   * cell heats and its internal resistance rises"] */
  heating: 0.3,
  /** and r falls back with this time constant, s [estimated] */
  coolTau: 120,
  /** analogue meters: full scale of each range, and the divisions on the scale */
  ammeterRanges: [50, 200] as const,
  ammeterDivisions: [50, 100] as const,
  voltmeterRanges: [500, 2000] as const,
  voltmeterDivisions: [100, 100] as const,
  /** needles: period and damping ratio [estimated: a damped moving-coil meter] */
  needlePeriod: 0.8,
  needleDamping: 0.7,
  /** the needle's stops, as a share of full scale */
  stopHigh: 1.04,
  stopLow: -0.03,
  /** mistakes */
  tags: {
    /** the key held down this long at a stretch, s [sheet: close k only for a moment] */
    keyHeldS: 8,
    /** the sheet's current step, mA, and the steps that still count as "about 25 mA" */
    stepMA: 25,
    stepMin: 12,
    stepMax: 40,
    /** the first reading above this, mA: not started from the top of the rheostat [sheet] */
    startMaxMA: 60,
    /** a reading further than this from the needle, in divisions */
    readDivisions: 1,
  },
} as const;

/** fixed time step of the model, s */
export const VI_DT = 0.01;

/** The terminals on the bench: cell, tap key, ammeter, R₁, rheostat (two ends and the slider),
 * voltmeter. */
export const VI_TERMINALS = [
  'cell.+',
  'cell.-',
  'key.a',
  'key.b',
  'amm.+',
  'amm.-',
  'r1.a',
  'r1.b',
  'rh.A',
  'rh.B',
  'rh.C',
  'volt.+',
  'volt.-',
] as const;
export type ViTerminal = (typeof VI_TERMINALS)[number];
