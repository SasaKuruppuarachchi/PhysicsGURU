/**
 * Parameters of the method-of-cooling lab (teacher's sheet 27): a polished copper calorimeter
 * with lid and stirrer hangs by threads from two clamp stands in front of an electric fan; it is
 * filled first with hot water, then with the same volume of the hot liquid. Every value is
 * labelled:
 *  [sheet]     given on the teacher's lab sheet or in the NIE handbook
 *  [textbook]  standard physical value
 *  [estimated] chosen to give realistic classroom behaviour; tune with the teacher (Q28)
 */

import { PARAMS } from './params';

export const COOL_PARAMS = {
  /** room temperature mean and spread, °C [brief: 29 °C with small variation] */
  roomTemp: { mean: 29, spread: 1.0 },
  /** room drift over the lesson, °C per hour [estimated: a warming afternoon room] */
  roomDriftPerHour: [-0.3, 0.8] as const,

  /** calorimeter with its stirrer and lid, kg [estimated: a small school calorimeter] */
  calorimeterMass: [0.058, 0.072] as const,
  /** specific heat capacity of copper, J kg⁻¹ K⁻¹ [textbook] */
  calorimeterS: 385,
  /** inner radius and height of the calorimeter, m [estimated: the shared school calorimeter,
   * 6.2 cm across and 7.5 cm deep, as drawn] */
  radius: PARAMS.calorimeterInnerDiameter / 2,
  height: PARAMS.calorimeterInnerHeight,
  /** the fill mark is this far below the rim, m [sheet: 1–1.5 cm below the rim] */
  markBelowRim: [0.01, 0.015] as const,

  /** the liquid: coconut oil. Density, kg/m³ [textbook 915–925] */
  liquidDensity: 920,
  /** its specific heat capacity, J kg⁻¹ K⁻¹ [textbook ≈ 2000; the spread between bottles is
   * estimated] */
  liquidS: [1950, 2100] as const,
  /** hot water and hot liquid when poured, °C [sheet: 70–80 °C; poured a little above] */
  pourTemp: [78, 82] as const,

  /** forced-convection coefficient by fan speed (0 = off), W m⁻² K⁻¹ [estimated: free convection
   * ≈ 10; a desk fan close by 60–140]. Fan speed 2 cools the water from 75 to 35 °C in about
   * 17 min and the liquid in about 8 min. */
  fanH: [12, 65, 100, 135] as const,
  /** the dry wall above the liquid runs cooler than the wetted wall: its share of the loss
   * [estimated: copper conducts well, so it is not far below the liquid] */
  dryWallShare: 0.6,
  /** lid and bottom lose heat at this share of the fan's coefficient (the fan blows at the side)
   * [estimated] */
  endShare: 0.5,
  /** emissivity of the polished copper [textbook 0.03–0.07] */
  emissivity: 0.05,
  /** standing on the bench instead of hanging adds this conductance to the bench, W/K
   * [estimated] */
  benchConductance: 0.25,

  /** evaporation from hot water, W per K above room, lid on / lid off [estimated: ≈ 4 W from an
   * open cup at 60 °C, a tenth with the lid on]. The liquid evaporates this share of it. */
  evapLidOn: 0.01,
  evapLidOff: 0.12,
  liquidEvapShare: 0.02,
  /** specific latent heat of vaporisation of water, J/kg [textbook, at 50–60 °C] */
  latentVap: 2.38e6,

  /** without stirring the thermometer's bulb (in the middle) reads warmer than the mean by this
   * share of (θ − θ_R) [estimated]; the oil, more viscous, mixes worse */
  strataWater: 0.03,
  strataLiquid: 0.06,
  /** time for the layers to form or mix, s [estimated] */
  strataTau: 40,

  /** the thermometer: −10–110 °C in 0.2 °C divisions [sheet] */
  thermometer: { min: -10, max: 110, division: 0.2 },
  /** the sheet reads every half minute until 35 °C [sheet] */
  readEveryS: 30,
  stopAt: 35,

  tags: {
    /** fills differing by more than this share of the depth count as unequal volumes */
    unequalFill: 0.05,
    /** the liquid left unstirred for longer than this while cooling, s */
    stirGapS: 60,
    /** the lid off for longer than this while cooling, s */
    lidOffS: 30,
  },
};
