/**
 * View models: the only data apparatus components read. The experiment fills these from the
 * simulation every frame (rendering never owns physics values). They are plain mutable objects
 * read inside useFrame, so animation does not re-render React.
 *
 * A glTF replacement for a component must read the same view and animate nodes with the same
 * names (listed in PART_NAMES).
 */

export interface ThermometerView {
  /** true temperature at the bulb, °C */
  temp: number;
  /** highlight for "tap me" affordance */
  highlight: boolean;
}

export interface HeaterView {
  /** 0 closed … 1 fully open */
  stopperOpen: number;
  /** 0 … 1 steam wisps from the vent */
  steam: number;
  /** 0 whole … 1 front half cut away (cross-section of the sample tube and chute) */
  cutaway: number;
  highlight: boolean;
}

export interface BurnerView {
  lit: boolean;
  highlight: boolean;
}

export interface CalorimeterView {
  /** water surface height above the inner bottom, m */
  waterLevel: number;
  /** 0 on … 1 lifted off */
  lidOpen: number;
  /** 0 on the calorimeter … 1 set aside on the bench (while water is poured in) */
  lidAside: number;
  /** stirrer height offset, m (animated by the experiment) */
  stirOffset: number;
  /** pieces inside (visible when the lid is open) */
  piecesInside: boolean;
  /** ghost line: target water level, m, or null */
  ghostLevel: number | null;
  /** 0 whole … 1 front half cut away */
  cutaway: number;
  /** 0 dry … 1 the outer wall misted with dew */
  dew: number;
  highlight: boolean;
}

export interface PiecesView {
  /** 'heater' (hidden in the tube) | 'falling' (progress 0..1) | 'calorimeter' */
  where: 'heater' | 'falling' | 'calorimeter';
  progress: number;
}

export interface BalanceView {
  /** notch index per beam */
  riders: number[];
  /** −1 … 1, positive = pan side heavy */
  pointer: number;
  /** what sits on the pan */
  load: 'none' | 'calorimeter';
  /** current height of the pan above its level position (m), written by the renderer so
   *  whatever sits on the pan rides up and down with it */
  panOffset: number;
  highlight: boolean;
}

export interface StopwatchView {
  /** displayed elapsed time, s */
  elapsed: number;
  running: boolean;
  highlight: boolean;
}

export interface BeakerView {
  /** 0 upright … 1 fully tilted (pouring) */
  tilt: number;
  /** water left in the beaker, 0..1 */
  fill: number;
  pouring: boolean;
}

export interface SplashView {
  /** increments each time a splash happens; the effect plays once per change */
  count: number;
}

export interface IceView {
  /** the piece in the tongs: lifted from the bowl, on the filter paper, over the calorimeter,
   * being lowered, or none */
  held: 'none' | 'bowl' | 'paper' | 'above' | 'lowering';
  /** 0..1 along the move to the current place */
  progress: number;
  /** height of the held piece above the water while lowering, m */
  height: number;
  /** cube edge of the held piece, m */
  heldSize: number;
  /** cube edges of the pieces in the water, m */
  inWater: number[];
  /** pushed under by the stirrer (stirred a moment ago) */
  submerged: boolean;
}

export interface LabViews {
  steamThermo: ThermometerView;
  calThermo: ThermometerView;
  heater: HeaterView;
  burner: BurnerView;
  calorimeter: CalorimeterView;
  pieces: PiecesView;
  balance: BalanceView;
  stopwatch: StopwatchView;
  beaker: BeakerView;
  splash: SplashView;
  ice: IceView;
}

export function createViews(): LabViews {
  return {
    steamThermo: { temp: 29, highlight: false },
    calThermo: { temp: 29, highlight: false },
    heater: { stopperOpen: 0, steam: 0, cutaway: 0, highlight: false },
    burner: { lit: false, highlight: false },
    calorimeter: {
      waterLevel: 0,
      lidOpen: 0,
      lidAside: 0,
      cutaway: 0,
      dew: 0,
      stirOffset: 0,
      piecesInside: false,
      ghostLevel: null,
      highlight: false,
    },
    pieces: { where: 'heater', progress: 0 },
    balance: { riders: [0, 0, 0, 0], pointer: 0, load: 'none', panOffset: 0, highlight: false },
    stopwatch: { elapsed: 0, running: false, highlight: false },
    beaker: { tilt: 0, fill: 1, pouring: false },
    splash: { count: 0 },
    ice: { held: 'none', progress: 0, height: 0, heldSize: 0, inWater: [], submerged: false },
  };
}

/** Node names a glTF model must provide (moving parts are separate nodes). */
export const PART_NAMES = {
  calorimeter: ['calorimeter_body', 'calorimeter_water', 'calorimeter_lid', 'calorimeter_stirrer'],
  heater: ['heater_body', 'heater_chute', 'heater_stopper', 'heater_vent'],
  burner: ['burner_body', 'burner_flame'],
  thermometer: ['thermo_glass', 'thermo_thread', 'thermo_scale'],
  balance: [
    'balance_base',
    'balance_beams',
    'balance_rider_0',
    'balance_rider_1',
    'balance_rider_2',
    'balance_rider_3',
    'balance_pointer',
    'balance_pan',
  ],
  stopwatch: ['stopwatch_body', 'stopwatch_hand'],
  beaker: ['beaker_body', 'beaker_water', 'beaker_stream'],
} as const;
