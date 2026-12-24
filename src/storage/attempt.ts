/**
 * The attempt record. This is exactly what the Phase 1 backend will store (sync payload), so it is
 * versioned, typed, self-contained and small (~2–3 KB as JSON). Never change a field's meaning:
 * add fields, bump ATTEMPT_SCHEMA, and keep `migrate` able to read old records.
 *
 * Every record has the `AttemptBase` envelope; what was measured (`hidden`, `readings` and the
 * stage results) is per experiment, told apart by `experimentId`. A new experiment adds its own
 * branch to `AttemptRecord`; that is not a change of meaning, so the schema stays.
 */
import type { MaterialId } from '../sim/materials';
import type { Category, MistakeTag } from '../sim/mistakes';
import type { ErrorFormula } from '../sim/calc';
import type { HelpMap } from '../engine/ladder';
import type { Lang } from '../i18n/translator';

export const ATTEMPT_SCHEMA = 1 as const;

export interface TimedReading {
  /** seconds (since boiling for heating readings; stopwatch time for the θ–t table) */
  t: number;
  /** what the student entered, °C */
  value: number;
  /** what a careful reading (eye level) would give, °C */
  truth: number;
  /** eye angle, degrees (+ above) */
  eye: number;
}

export interface MassReading {
  /** entered, g */
  value: number;
  /** true mass rounded to the balance resolution, g */
  truth: number;
  balanced: boolean;
}

/** The fields every experiment's record has. */
export interface AttemptBase {
  schema: typeof ATTEMPT_SCHEMA;
  id: string;
  experimentId: string;
  experimentVersion: string;
  appVersion: string;
  mode: 'practice' | 'exam';
  lang: Lang;
  seed: number;
  altitudeM: number;
  /** per category the experiment has (exp26 has all five; no graph → no `graph` entry) */
  scores: Partial<Record<Category, number>>;
  stars: Partial<Record<Category, 0 | 1 | 2 | 3>>;
  total: number;
  xp: number;
  precisionBadge: boolean;
  mistakes: { tag: string; stage: string; detail?: number }[];
  hintsUsed: number;
  /** free passes spent on unlocking answers (D87); missing = none */
  passesUsed?: number;
  restarts: number;
  startedAt: string;
  finishedAt: string | null;
}

/** Experiment 26: specific heat capacity of a solid by the method of mixtures. */
export interface Exp26Attempt extends AttemptBase {
  experimentId: 'exp26';
  scores: Record<Category, number>;
  stars: Record<Category, 0 | 1 | 2 | 3>;
  hidden: {
    material: MaterialId;
    trueS: number;
    sampleMassG: number;
    calorimeterMassG: number;
    roomTemp: number;
    steamTemp: number;
  };
  readings: {
    m1: MassReading | null;
    m2: MassReading | null;
    m3: MassReading | null;
    thetaS: number | null;
    thetaR: TimedReading | null;
    heating: TimedReading[];
    table: TimedReading[];
  };
  procedure: {
    transferDuration: number | null;
    stopwatchOffset: number | null;
    gapBelowRimCm: number | null;
  };
  graph: {
    /** t values of the points chosen for the cooling line */
    coolingPoints: number[];
    /** t of the point picked as the maximum */
    theta1T: number | null;
    theta1: number | null;
    theta2: number | null;
    /** θm the student entered (accepted) */
    thetaM: number | null;
    /** was the first θm entry right? */
    thetaMFirstOk: boolean | null;
  };
  calc: {
    help?: HelpMap;
    errorFormula: ErrorFormula;
    /** the student's final entries per step */
    entered: Record<string, number>;
    /** index of the first wrong step at the first check (−1 = all right) */
    firstWrong: number;
    /** steps right at the first check */
    firstCorrect: number;
    checks: number;
    /** S and ΔS computed correctly from the student's own readings and θm */
    S: number | null;
    dS: number | null;
  };
  viva: { ids: string[]; answers: number[]; correct: number };
  mistakes: { tag: MistakeTag; stage: string; detail?: number }[];
}

export interface Exp28Trial {
  m2: MassReading | null;
  theta1: TimedReading | null;
  theta2: TimedReading | null;
  m3: MassReading | null;
  /** pieces added */
  pieces: number;
  /** true θ when the first piece went in, and the true lowest θ (for scoring), °C */
  trueTheta1: number | null;
  trueTheta2: number | null;
}

/** Sheet 28 (NIE 2017 no. 27): specific latent heat of fusion of ice by the method of mixtures. */
export interface Exp28Attempt extends AttemptBase {
  experimentId: 'exp28';
  hidden: {
    trueL: number;
    calorimeterMassG: number;
    roomTemp: number;
    dewPoint: number;
    humidity: number;
  };
  readings: {
    m1: MassReading | null;
    /** room temperature θ (thermometer in the air) */
    room: TimedReading | null;
    trials: Exp28Trial[];
  };
  procedure: {
    /** trials planned (fewer than configured if the student stopped early), and how θ₁ and θ₂
     * were set (°C from room temperature) */
    trials: number;
    startAbove: number;
    endBelow: number;
    /** water level as a share of the inner height, per trial */
    fillShare: number[];
    /** offered to stop after CONFIG.offerSkipAfter trials: did all, stopped there, or not asked */
    trialsChoice: 'all' | 'stop' | null;
  };
  calc: {
    help?: HelpMap;
    errorMethod: 'meanDeviation' | 'sheet';
    entered: Record<string, number>;
    firstWrong: number;
    firstCorrect: number;
    checks: number;
    /** L from each trial, their mean and ΔL, computed from the student's own readings */
    Ls: number[];
    L: number | null;
    dL: number | null;
  };
  viva: { ids: string[]; answers: number[]; correct: number };
  mistakes: { tag: MistakeTag; stage: string; detail?: number }[];
}

/** One trial of sheet 29: cold water warmed by steam. */
export interface Exp29Trial {
  m2: MassReading | null;
  theta1: TimedReading | null;
  theta2: TimedReading | null;
  m3: MassReading | null;
  /** steam condensed in the water (true, g), drops from the jet tip that fell in, wipes */
  steamG: number;
  drops: number;
  wipes: number;
  /** true θ when the steam started, and the thermometer's true highest reading after it, °C */
  trueTheta1: number | null;
  trueTheta2: number | null;
}

/** Sheet 29: specific latent heat of vaporisation of water by the method of mixtures. */
export interface Exp29Attempt extends AttemptBase {
  experimentId: 'exp29';
  hidden: {
    trueL: number;
    calorimeterMassG: number;
    roomTemp: number;
    dewPoint: number;
  };
  readings: {
    m1: MassReading | null;
    room: TimedReading | null;
    trials: Exp29Trial[];
  };
  procedure: {
    trials: number;
    startBelow: number;
    endAbove: number;
    /** water below the rim, mm, per trial */
    rimGapMm: number[];
    trialsChoice: 'all' | 'stop' | null;
  };
  calc: {
    help?: HelpMap;
    errorMethod: 'meanDeviation' | 'sheet';
    entered: Record<string, number>;
    firstWrong: number;
    firstCorrect: number;
    checks: number;
    Ls: number[];
    L: number | null;
    dL: number | null;
  };
  viva: { ids: string[]; answers: number[]; correct: number };
  mistakes: { tag: MistakeTag; stage: string; detail?: number }[];
}

/** A length read with the vernier callipers or the metre rule, mm. */
export interface LengthReading {
  value: number;
  /** the true length rounded to the instrument, mm */
  truth: number;
}

/** One occasion (a head of the constant-level tank) of sheet 31. */
export interface Exp31Trial {
  /** the tank's level above the inlet, m */
  head: number | null;
  theta1: TimedReading | null;
  theta2: TimedReading | null;
  theta3: TimedReading | null;
  theta4: TimedReading | null;
  /** stopwatch time entered, s, and its truth */
  t: { value: number; truth: number } | null;
  m2: MassReading | null;
  /** worst thermometer trend when the readings were taken, °C per minute */
  driftAtRead: number | null;
  /** k from the true values at the reading */
  trueK: number | null;
}

/** Sheet 31: thermal conductivity of a metal by Searle's method. */
export interface Exp31Attempt extends AttemptBase {
  experimentId: 'exp31';
  hidden: {
    trueK: number;
    roomTemp: number;
    diameterMm: number;
    holeSpacingMm: number;
  };
  readings: {
    D: (LengthReading | null)[];
    d: (LengthReading & { by: 'vernier' | 'rule' }) | null;
    m1: MassReading | null;
    trials: Exp31Trial[];
  };
  procedure: {
    trials: number;
    trialsChoice: 'all' | 'stop' | null;
    mercury: boolean;
  };
  calc: {
    help?: HelpMap;
    errorMethod: 'meanDeviation' | 'sheet';
    entered: Record<string, number>;
    firstWrong: number;
    firstCorrect: number;
    checks: number;
    ks: number[];
    k: number | null;
    dk: number | null;
  };
  viva: { ids: string[]; answers: number[]; correct: number };
  mistakes: { tag: MistakeTag; stage: string; detail?: number }[];
}

/** One vernier reading of the spectrometer, as the student read it and as it was. */
export interface VernierEntry {
  /** the main-scale mark before the vernier's zero, degrees (as entered) */
  main: number;
  /** the coinciding vernier division (as entered) */
  div: number;
  /** main + div × 1′, arc-minutes */
  value: number;
  /** what the vernier showed (to the least count), arc-minutes */
  truth: number;
}

/** One telescope position of sheet 21: both verniers, where the cross-wire was. */
export interface Exp21Position {
  v1: VernierEntry | null;
  v2: VernierEntry | null;
  /** the vertical cross-wire off the image when read, arc-minutes (null: no image in view) */
  offMin: number | null;
}

/** Sheets 21(i) and 21(ii): the spectrometer (prism angle; minimum deviation and n). */
export interface Exp21Attempt extends AttemptBase {
  experimentId: 'exp21i' | 'exp21ii';
  hidden: {
    /** prism angle, degrees, and refractive index for the sodium D line */
    A: number;
    n: number;
    /** vernier eccentricity, arc-minutes */
    eccMin: number;
    /** 21(ii): the minimum deviation, degrees */
    minDev: number;
  };
  readings: { Q: Exp21Position; P: Exp21Position };
  procedure: {
    /** as each adjustment was left: right or not */
    eyepiece: boolean | null;
    telescope: boolean | null;
    collimator: boolean | null;
    slit: boolean | null;
    levelled: boolean | null;
    /** 21(ii): the deviation where the table was clamped, minus the minimum, arc-minutes */
    pastMinMin: number | null;
    /** 21(ii): the prism angle given to the student, arc-minutes */
    givenA: number | null;
  };
  /** 21(i): the scale's main division, the vernier's divisions and span, the least count */
  count: {
    help?: HelpMap;
    entered: Record<string, number>;
    checks: number;
    firstCorrect: number;
    /** practice in 21(i): wrong tries and unlocked answers per step (D87) */
  };
  calc: {
    help?: HelpMap;
    entered: Record<string, number>;
    firstWrong: number;
    firstCorrect: number;
    checks: number;
    /** the result from the student's own readings: A (arc-minutes) or n */
    result: number | null;
    /** practice in 21(i), as for `count` */
  };
  viva: { ids: string[]; answers: number[]; correct: number };
  mistakes: { tag: MistakeTag; stage: string; detail?: number }[];
}

/** Any experiment's record (one branch per experiment, by `experimentId`). */
/** One cooling–warming trial of sheet 30. */
export interface Exp30Trial {
  /** the dew film appears (cooling), clears (warming), °C */
  T2: TimedReading | null;
  T1: TimedReading | null;
  pieces: number;
  /** true water temperature when the film became visible / cleared (for scoring), °C */
  trueAppear: number | null;
  trueClear: number | null;
}

export interface Exp30Attempt extends AttemptBase {
  experimentId: 'exp30';
  hidden: {
    dewPoint: number;
    /** true relative humidity at the room temperature θ the student used, % */
    trueRH: number | null;
    roomStart: number;
  };
  readings: {
    /** room before and after */
    theta1: TimedReading | null;
    theta2: TimedReading | null;
    trials: Exp30Trial[];
  };
  procedure: {
    trials: number;
    trialsChoice: 'all' | 'stop' | null;
    fillShare: number | null;
    /** the fan was switched off / the glass sheet and the reference were placed */
    fanOff: boolean;
    screen: boolean;
    reference: boolean;
  };
  calc: {
    help?: HelpMap;
    pairing: 'sheet' | 'extreme';
    entered: Record<string, number>;
    firstWrong: number;
    firstCorrect: number;
    checks: number;
    /** from the student's own readings */
    T: number | null;
    RH: number | null;
    dRH: number | null;
  };
  viva: { ids: string[]; answers: number[]; correct: number };
}

/** One balance of sheet 33: R′ in the left gap and the balance length l. */
export interface Exp33Trial {
  /** R′ set on the box, Ω */
  Rp: number;
  /** l as entered, cm; the scale under the jockey (to 0.1 cm); the true balance point, cm */
  l: { value: number; truth: number; balance: number } | null;
}

export interface Exp33Attempt extends AttemptBase {
  experimentId: 'exp33';
  hidden: {
    /** the coil's resistance, Ω */
    R: number;
    endACm: number;
    endBCm: number;
    /** R with the true end corrections from the student's readings, Ω (null if too few) */
    endCorrectedR: number | null;
  };
  readings: { trials: Exp33Trial[] };
  procedure: {
    trials: number;
    trialsChoice: 'all' | 'stop' | null;
    /** times "check the circuit" was pressed, and how many wires the final circuit had */
    wiringChecks: number;
    wires: number;
  };
  /** the first row worked by hand: 1/R′ and 1/l */
  table: {
    help?: HelpMap;
    entered: Record<string, number>;
    checks: number;
    firstOk: boolean | null;
  };
  graph: {
    /** the two handles of the student's line (x = 1/R′ in Ω⁻¹, y = 1/l in cm⁻¹) */
    p1: { x: number; y: number } | null;
    p2: { x: number; y: number } | null;
    G: number | null;
    C: number | null;
    /** least squares through the plotted points */
    bestG: number | null;
    bestC: number | null;
    dG: number | null;
    gradientError: number | null;
  };
  calc: {
    help?: HelpMap;
    entered: Record<string, number>;
    firstWrong: number;
    firstCorrect: number;
    checks: number;
    /** from the student's own line */
    R: number | null;
    dR: number | null;
  };
  viva: { ids: string[]; answers: number[]; correct: number };
}

/** One balance of sheet 34, at a temperature on the way up or down. */
export interface Exp25Mark {
  value: number;
  truth: number;
}

export interface Exp25Trial {
  /** the temperature aimed at, °C (null: θR, the room) and the way the bath was going */
  target: number | null;
  dir: 'up' | 'down';
  /** M's level as read on the rule, mm (C set back to P first) */
  m: Exp25Mark | null;
  /** the thermometer as read, °C */
  theta: Exp25Mark | null;
  /** at the reading: the mercury in C above P, mm, and the gas behind the thermometer, °C */
  offMark: number | null;
  gasLag: number | null;
}

export interface Exp25Attempt extends AttemptBase {
  experimentId: 'exp25';
  hidden: {
    room: number;
    /** the barometer, mmHg */
    atmosphere: number;
    bulbCm3: number;
    deadCm3: number;
    /** what this apparatus gives read perfectly (below 1/273.15: the glass and dead space) */
    apparatusGamma: number;
    /** γV from a least-squares line through the student's own points (null if too few) */
    gammaFromPoints: number | null;
  };
  readings: {
    /** the barometer h and the pointer P's mark on the rule, mm */
    atmosphere: Exp25Mark | null;
    pointer: Exp25Mark | null;
    trials: Exp25Trial[];
  };
  procedure: {
    trials: number;
    trialsChoice: 'all' | 'stop' | null;
    /** taps of the stirrer */
    stirs: number;
  };
  /** the first column worked by hand: hθ = (h + h′)/2 */
  table: {
    help?: HelpMap;
    entered: Record<string, number>;
    checks: number;
    firstOk: boolean | null;
  };
  graph: {
    /** the two handles of the student's line (x = θ in °C, y = hθ in mm) */
    p1: { x: number; y: number } | null;
    p2: { x: number; y: number } | null;
    G: number | null;
    C: number | null;
    bestG: number | null;
    bestC: number | null;
    dG: number | null;
    dC: number | null;
    gradientError: number | null;
  };
  calc: {
    help?: HelpMap;
    entered: Record<string, number>;
    firstWrong: number;
    firstCorrect: number;
    checks: number;
    gamma: number | null;
    dGamma: number | null;
  };
  viva: { ids: string[]; answers: number[]; correct: number };
}

export interface Exp34Trial {
  /** the temperature aimed at, °C (null: θR, the room) and the way the bath was going */
  target: number | null;
  dir: 'up' | 'down';
  /** the box in the right gap, Ω */
  R: number;
  /** l as entered, cm; the scale under the jockey (to 0.1 cm); the true balance point, cm */
  l: { value: number; truth: number; balance: number } | null;
  /** θ as entered, the thermometer to its division and the coil's true temperature, °C */
  theta: { value: number; truth: number; coil: number } | null;
}

export interface Exp34Attempt extends AttemptBase {
  experimentId: 'exp34';
  hidden: {
    /** the coil at 0 °C, Ω, its α, per °C, and the room, °C */
    R0: number;
    alpha: number;
    room: number;
    endACm: number;
    endBCm: number;
    /** α from a least-squares line through the student's own points (null if too few) */
    alphaFromPoints: number | null;
  };
  readings: { trials: Exp34Trial[] };
  procedure: {
    trials: number;
    trialsChoice: 'all' | 'stop' | null;
    wiringChecks: number;
    wires: number;
    /** taps of the stirrer */
    stirs: number;
  };
  /** the first column worked by hand: the mean l and Rθ */
  table: {
    help?: HelpMap;
    entered: Record<string, number>;
    checks: number;
    firstOk: boolean | null;
  };
  graph: {
    /** the two handles of the student's line (x = θ in °C, y = Rθ in Ω) */
    p1: { x: number; y: number } | null;
    p2: { x: number; y: number } | null;
    G: number | null;
    C: number | null;
    bestG: number | null;
    bestC: number | null;
    dG: number | null;
    dC: number | null;
    gradientError: number | null;
  };
  calc: {
    help?: HelpMap;
    entered: Record<string, number>;
    firstWrong: number;
    firstCorrect: number;
    checks: number;
    alpha: number | null;
    dAlpha: number | null;
  };
  viva: { ids: string[]; answers: number[]; correct: number };
}

/** One balance of sheet 35: the method, where Q was, R₀ (graph method) and l. */
export interface Exp35Trial {
  /** circuit (a), circuit (b), or the graph method (circuit b with the larger driver and R₀) */
  method: 'a' | 'b' | 'g';
  /** the two-way key: C (E₁ alone) or D (E₂, or E₁ and E₂ opposing) */
  q: 'C' | 'D';
  /** R₀ in series with the driver, Ω (graph method), else 0 */
  R0: number;
  /** l as entered, cm; the scale under the jockey (to 0.1 cm); the true balance point, cm */
  l: { value: number; truth: number; balance: number } | null;
}

export interface Exp35Attempt extends AttemptBase {
  experimentId: 'exp35';
  hidden: {
    /** the Leclanché cell E₁ and the Daniell cell E₂, V, and their true ratio */
    E1: number;
    E2: number;
    ratio: number;
    wireOhms: number;
    endACm: number;
  };
  readings: { trials: Exp35Trial[] };
  procedure: {
    /** the graph method's pairs planned (fewer if the student stopped early) */
    pairs: number;
    trialsChoice: 'all' | 'stop' | null;
    wiringChecks: number;
    wires: number;
    rewiringChecks: number;
  };
  /** circuits (a) and (b): E₁/E₂ and its error, worked by hand */
  ratios: {
    help?: HelpMap;
    entered: Record<string, number>;
    checks: number;
    firstCorrect: number;
    a: number | null;
    dA: number | null;
    b: number | null;
    dB: number | null;
  };
  graph: {
    /** the two handles of the student's line (x = l₁″, y = l₂″, cm) */
    p1: { x: number; y: number } | null;
    p2: { x: number; y: number } | null;
    G: number | null;
    C: number | null;
    bestG: number | null;
    bestC: number | null;
    dG: number | null;
    dC: number | null;
    gradientError: number | null;
  };
  calc: {
    help?: HelpMap;
    entered: Record<string, number>;
    firstWrong: number;
    firstCorrect: number;
    checks: number;
    /** E₁/E₂ from the student's own line, and its error */
    ratio: number | null;
    dRatio: number | null;
  };
  viva: { ids: string[]; answers: number[]; correct: number };
}

/** One balance of sheet 37: the box R across the cell and the balance length. */
export interface Exp37Trial {
  /** the box R, Ω */
  R: number;
  /** l as entered, cm; the scale under the jockey (to 0.1 cm); the true balance point, cm */
  l: { value: number; truth: number; balance: number } | null;
  /** k₁ was closed this long without a break by the time l was read, s */
  loadS: number;
}

export interface Exp37Attempt extends AttemptBase {
  experimentId: 'exp37';
  hidden: {
    /** the Leclanché cell's emf (V) and internal resistance (Ω) at the start */
    E: number;
    r: number;
    wireOhms: number;
    endACm: number;
  };
  readings: { trials: Exp37Trial[] };
  procedure: {
    /** readings planned (fewer if the student stopped early) */
    planned: number;
    trialsChoice: 'all' | 'stop' | null;
    wiringChecks: number;
    wires: number;
    /** the longest time k₁ stayed closed, s */
    longestLoadS: number;
  };
  /** one column of 1/R and 1/l (10⁻³ cm⁻¹) worked by hand */
  table: {
    help?: HelpMap;
    entered: Record<string, number>;
    checks: number;
    firstOk: boolean | null;
  };
  graph: {
    /** the two handles of the student's line (x = 1/R in Ω⁻¹, y = 1/l in 10⁻³ cm⁻¹) */
    p1: { x: number; y: number } | null;
    p2: { x: number; y: number } | null;
    G: number | null;
    C: number | null;
    bestG: number | null;
    bestC: number | null;
    dG: number | null;
    dC: number | null;
    gradientError: number | null;
  };
  calc: {
    help?: HelpMap;
    entered: Record<string, number>;
    firstWrong: number;
    firstCorrect: number;
    checks: number;
    /** r from the student's own line, and its error, Ω */
    r: number | null;
    dr: number | null;
  };
  viva: { ids: string[]; answers: number[]; correct: number };
}

/** A meter reading of sheet 32: as entered, what the needle showed, and the range, mA or mV. */
export interface Exp32Meter {
  value: number;
  truth: number;
  range: number;
}

/** One point of sheet 32: the rheostat setting and the two meter readings. */
export interface Exp32Trial {
  /** rheostat slider, 0 at end A to 1 at end B */
  slider: number;
  V: Exp32Meter | null;
  I: Exp32Meter | null;
  /** seconds the key was held down for this reading (the longest press) */
  keyS: number;
}

export interface Exp32Attempt extends AttemptBase {
  experimentId: 'exp32';
  hidden: {
    /** the cell's emf, V, and internal resistance, Ω, at the start */
    E: number;
    r: number;
    /** what an ideal line through the student's own points would give (null if too few) */
    rFromPoints: number | null;
    EFromPoints: number | null;
  };
  readings: { trials: Exp32Trial[] };
  procedure: {
    trials: number;
    trialsChoice: 'all' | 'stop' | null;
    wiringChecks: number;
    wires: number;
    /** times a meter's leads were swapped after it read backwards */
    leadSwaps: number;
  };
  graph: {
    /** the two handles of the student's line (x = V in mV, y = I in mA) */
    p1: { x: number; y: number } | null;
    p2: { x: number; y: number } | null;
    G: number | null;
    C: number | null;
    bestG: number | null;
    bestC: number | null;
    dG: number | null;
    dC: number | null;
    gradientError: number | null;
  };
  calc: {
    help?: HelpMap;
    entered: Record<string, number>;
    firstWrong: number;
    firstCorrect: number;
    checks: number;
    /** from the student's own line: r, Ω; E, V; and their errors */
    r: number | null;
    dr: number | null;
    E: number | null;
    dE: number | null;
  };
  viva: { ids: string[]; answers: number[]; correct: number };
}

/** A distance read on the optical bench's rule: as entered and from the marks (to 1 mm), cm. */
export interface Exp22Mark {
  value: number;
  truth: number;
}

/**
 * One image on the optical bench of sheets 22(i)/(ii). Real: u and v (lens to the search pin).
 * Virtual (mirror method): u, x (lens to mirror) and y (mirror to pin B), v = y − x. Distances
 * are entered without signs; the sheets' signs come in the table (v of a real image is negative).
 */
export interface Exp22Trial {
  kind: 'real' | 'virtual';
  u: Exp22Mark | null;
  v: Exp22Mark | null;
  x: Exp22Mark | null;
  y: Exp22Mark | null;
  /** the matched tip minus the image along the rule when it was read, cm */
  gap: number | null;
  /** the true image distance in the sheets' convention, cm */
  vTrue: number | null;
  /** the eye's distance behind the nearest pin when it was read, cm */
  eyeBack: number | null;
}

/** One cooling run of sheet 27 (water, then the liquid). */
export interface Exp27Run {
  /** fill depth as a share of the calorimeter's height */
  fill: number | null;
  /** fan speed when the stopwatch started (0 = off) */
  fan: number | null;
  /** readings every half minute from the stopwatch's start (t in s) */
  readings: TimedReading[];
  /** readings the lab partner recorded (the last ones) */
  partnerFrom: number | null;
  /** mass with this content after cooling (m₁ or m₂) */
  mass: MassReading | null;
}

/** The tangents at one temperature θ′ (gradients in °C/min, negative; null = not drawn). */
export interface Exp27Tangent {
  theta: number;
  w: number | null;
  l: number | null;
  /** the gradients of the student's own curves there (local fit), °C/min */
  wTrue: number | null;
  lTrue: number | null;
}

export interface Exp27Attempt extends AttemptBase {
  experimentId: 'exp27';
  hidden: {
    liquidS: number;
    calorimeterMassG: number;
    roomTemp: number;
  };
  readings: {
    m: MassReading | null;
    /** room temperature at the start θ′ and the end θ″ */
    room1: TimedReading | null;
    room2: TimedReading | null;
    water: Exp27Run;
    liquid: Exp27Run;
  };
  procedure: {
    /** readings read by hand before the partner may take over */
    handReadings: number;
    /** the half range of each tangent, θ₁ = θ′ + h, θ₂ = θ′ − h, °C */
    halfRange: number;
  };
  graph: {
    tangents: Exp27Tangent[];
    /** mean |error| of the student's gradients against the curves' */
    gradientError: number | null;
  };
  calc: {
    help?: HelpMap;
    entered: Record<string, number>;
    firstWrong: number;
    firstCorrect: number;
    checks: number;
    /** s_l at each temperature from the student's tangents, their mean and ΔS */
    Ss: number[];
    S: number | null;
    dS: number | null;
  };
  viva: { ids: string[]; answers: number[]; correct: number };
  mistakes: { tag: MistakeTag; stage: string; detail?: number }[];
}

export interface Exp22Attempt extends AttemptBase {
  experimentId: 'exp22i' | 'exp22ii';
  hidden: {
    /** focal length in the sheets' convention (convex < 0), cm */
    f: number;
    /** the lens's optical centre minus the holder's index mark, cm */
    centreOffset: number;
  };
  /** (i) the rough focal length from a distant window: as read, and the true |f|, cm */
  rough: { value: number; truth: number; card: number } | null;
  readings: { trials: Exp22Trial[] };
  procedure: {
    plannedReal: number;
    plannedVirtual: number;
    trialsChoice: 'all' | 'stop' | null;
    /** readings taken without moving the eye to both sides first */
    noSwing: number;
  };
  /** one column of 1/u and 1/v (10⁻² cm⁻¹, signed) worked by hand */
  table: {
    help?: HelpMap;
    entered: Record<string, number>;
    checks: number;
    firstOk: boolean | null;
  };
  graph: {
    /** the two handles of the student's line (x = 1/u, y = 1/v, in 10⁻² cm⁻¹) */
    p1: { x: number; y: number } | null;
    p2: { x: number; y: number } | null;
    G: number | null;
    C: number | null;
    bestG: number | null;
    bestC: number | null;
    dG: number | null;
    dC: number | null;
    gradientError: number | null;
  };
  calc: {
    help?: HelpMap;
    entered: Record<string, number>;
    firstWrong: number;
    firstCorrect: number;
    checks: number;
    /** f from the student's own line, and its error, cm */
    f: number | null;
    df: number | null;
  };
  viva: { ids: string[]; answers: number[]; correct: number };
}

export type AttemptRecord =
  | Exp26Attempt
  | Exp28Attempt
  | Exp29Attempt
  | Exp31Attempt
  | Exp30Attempt
  | Exp32Attempt
  | Exp33Attempt
  | Exp25Attempt
  | Exp34Attempt
  | Exp35Attempt
  | Exp37Attempt
  | Exp22Attempt
  | Exp21Attempt
  | Exp27Attempt;

/** Light structural check for records read back from storage or imported. */
export function isAttemptRecord(x: unknown): x is AttemptRecord {
  if (typeof x !== 'object' || x === null) return false;
  const r = x as Partial<AttemptRecord>;
  return (
    r.schema === ATTEMPT_SCHEMA &&
    typeof r.id === 'string' &&
    typeof r.experimentId === 'string' &&
    typeof r.seed === 'number' &&
    typeof r.readings === 'object' &&
    Array.isArray(r.mistakes)
  );
}

/** Upgrade older records (none yet). */
export function migrate(x: unknown): AttemptRecord | null {
  return isAttemptRecord(x) ? x : null;
}

export function newAttemptId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `a-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
