/**
 * Model parameters for the latent-heat-of-vaporisation lab (teacher's sheet 29). Every value is
 * labelled:
 *  [sheet]     given on the teacher's lab sheet
 *  [textbook]  standard physical value
 *  [estimated] chosen to give realistic classroom behaviour; tune with the teacher
 */

export const STEAM_PARAMS = {
  /** specific latent heat of vaporisation of water at 100 °C, J/kg [textbook 2.26 × 10⁶] */
  latentHeat: 2.26e6,
  /** temperature of the steam at the jet, °C [sheet: θ = 100 °C] */
  steamTemp: 100,
  /** room temperature mean and spread, °C [brief: 29 °C with small variation] */
  roomTemp: { mean: 29, spread: 1.0 },
  /** relative humidity [estimated: as sheet 28, the dew point stays below room − 5 °C] */
  humidity: [0.5, 0.65] as const,
  /** tap water this far below the room, °C [estimated, as exp26] */
  tapBelowRoom: [1.0, 2.5] as const,

  /** calorimeter → the cold container (a dry beaker packed in ice), W/K [estimated: ≈ 1 °C in
   * 15 s at 25 °C] */
  iceCoefficient: 1.6,
  /** temperature inside the ice container, °C [estimated] */
  iceTemp: 1,
  /** calorimeter + water → room in the jacket on the wooden wedges, W/K [estimated, as exp28] */
  lossCoefficient: [0.25, 0.38] as const,
  /** on the jacket's floor instead of the wedges multiplies the loss by this [estimated] */
  noSupportsFactor: 1.5,
  /** without the insulating screen the burner and the hot can warm the calorimeter, W
   * [estimated, as exp26's radiant heat] */
  radiantNoScreen: 1.4,
  /** evaporation from the open surface P = e·(θ − T_room + offset), W/K [estimated: ≈ 0.05 mg/s
   * at room + 5 °C] */
  evapCoefficient: 0.018,
  evapOffset: 4,
  /** dew on the outer wall, kg s⁻¹ K⁻¹ [estimated, as exp28] */
  dewRate: 5.5e-7,
  /** latent heat of condensation near 20–25 °C, J/kg [textbook 2.45 × 10⁶] */
  condensationHeat: 2.45e6,
  /** the small copper calorimeter (sheet: "කුඩා කැලරිමීටරය"), kg [estimated] */
  calorimeterMass: [0.04, 0.055] as const,
  /** its inner diameter and height, m [estimated: so that water 1–1.5 cm below the rim takes
   * the sheet's 1 g – 2 g of steam for 10 °C] */
  innerDiameter: 0.0496,
  innerHeight: 0.06,
  /** the sheet's level: 1 cm – 1.5 cm below the rim, m [sheet step 3] */
  fillGap: [0.01, 0.015] as const,

  /** the jet tip starts this high above the water once the calorimeter is in place, m */
  jetStart: 0.04,
  /** lowest the jet can go (its tip under the water), m */
  jetMin: -0.008,
  /** the sheet's "at the water surface": tip this far above the water, m [estimated] */
  jetBand: [0.0005, 0.006] as const,
  /** higher than this the steam is blown off the surface (sheet 29 note 9), m [estimated] */
  jetScatterAbove: 0.008,
  /** all of it scatters this much higher still, m [estimated] */
  jetScatterSpan: 0.025,
  /** water thrown out of the calorimeter by a scattering jet, g/s at full scatter [estimated] */
  scatterSprayGs: 0.004,
  /** the steam reaches the water while the tip is lower than this, m */
  jetReach: 0.035,

  /** a drop grows on the jet tip, g/s while steam flows [estimated: about one drop in 40 s] */
  dripGs: 0.0012,
  /** it falls at this size, g [textbook: a water drop ≈ 0.05 g] */
  dropGrams: 0.05,

  /** layering: the top runs ahead of the middle by this, °C per joule of steam heat; it mixes
   * with the time constant (stirred, still), s [estimated: ≈ 2 °C unstirred] */
  layerPerJ: 6e-4,
  layerTau: { stirred: 3, still: 40 },
  /** stirring mixes for this long after a stroke, s [estimated] */
  stirDecayTau: 4,
  /** the thermometer (bulb in the middle) reads θ − share·layer, and lags, s [estimated] */
  thermoLayerShare: 0.5,
  thermoTau: 3,

  // ---- what counts as a mistake (tags) ----
  /** no stroke for longer than this while steaming → poor_stirring, s [estimated] */
  poorStirringGap: 15,
  /** steam in before the tube and trap are steady → wet_steam, share of the steam [estimated] */
  wetTagShare: 0.02,
  /** jet scattering for longer than this → jet_scatter, s [estimated] */
  scatterTagS: 4,
  /** |(θ − θ₁) − (θ₂ − θ)| above this → unbalanced_range, °C [estimated; sheet: 5 below, 5 above] */
  unbalancedTagC: 2,
  /** dew left on the wall at weighing, kg → dew_on_wall [estimated, as exp28] */
  dewTagMass: 0.00002,
} as const;
