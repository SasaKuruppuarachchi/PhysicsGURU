/**
 * Model parameters for the latent-heat-of-fusion lab (teacher's sheet 28, NIE 2017 no. 27).
 * Every value is labelled:
 *  [sheet]     given on the teacher's lab sheet or in the NIE handbook
 *  [textbook]  standard physical value
 *  [estimated] chosen to give realistic classroom behaviour; tune with the teacher
 */

export const ICE_PARAMS = {
  /** specific latent heat of fusion of ice, J/kg [textbook 3.34 × 10⁵] */
  latentHeat: 3.34e5,
  /** density of ice, kg/m³ [textbook] */
  iceDensity: 917,
  /** room temperature mean and spread, °C [brief: 29 °C with small variation] */
  roomTemp: { mean: 29, spread: 1.0 },
  /** relative humidity of the room [estimated: a dry-ish day, so that the dew point stays
   * below room − 5 °C unless the student overshoots] */
  humidity: [0.55, 0.7] as const,
  /** warm water from the jug, °C [sheet: about 40 °C] */
  warmWater: [39, 42] as const,
  /** piece masses, kg [estimated: small pieces, 1–3 g] */
  pieceMass: [0.001, 0.003] as const,
  /** pieces drawn per trial (more than anyone needs) */
  piecesPerTrial: 40,

  /** melting coefficient h·A of a 2 g piece in stirred water, W/K [estimated: forced convection
   * h ≈ 1500 W m⁻² K⁻¹ over its ≈ 10 cm², so it melts in ≈ 50 s at 30 °C]; scales with the
   * piece's area, (m / 2 g)^(2/3) */
  meltCoefRef: 1.5,
  /** without stirring, melting is this many times slower [estimated] */
  stillMeltFactor: 4,
  /** stirring effect decays with this time constant after the last stroke, s [estimated, as exp26] */
  stirDecayTau: 8,
  /** a piece floats (part of it in the air) once the last stroke is this long ago, s [estimated] */
  floatAfterS: 5,
  /** fraction of a floating piece's surface in the air [textbook: ice floats ≈ 9/10 under] */
  floatingExposed: 0.1,
  /** free-convection coefficient from the room air to a floating piece, W m⁻² K⁻¹ [textbook range 5–25] */
  airCoefficient: 10,

  /** water on an unblotted piece, fraction of its mass [estimated] */
  wetFraction: [0.04, 0.08] as const,
  /** water left after blotting, fraction of the mass [estimated] */
  blottedFraction: 0.003,
  /** released higher than this above the water, a piece may splash, m [estimated] */
  splashAboveM: 0.01,
  /** splash certainty reached at this height, m [estimated] */
  splashFullM: 0.05,
  splashMaxProbability: 0.9,
  /** water thrown out by a splash, kg [estimated: a few drops to a small splash] */
  splashMass: [0.00005, 0.0003] as const,

  /** calorimeter + water → room, W/K, on wooden supports [estimated, as exp26's tripod] */
  lossCoefficient: [0.33, 0.48] as const,
  /** standing on the bench instead of the wooden supports multiplies the loss by this [estimated] */
  noSupportsFactor: 1.5,
  /** evaporation P = e·(θ − T_room + offset), W/K [estimated, as exp26] */
  evapLidOn: 0.03,
  evapLidOff: 0.25,
  evapOffset: 4,
  /** dew on the outer wall: kg s⁻¹ K⁻¹ below (and above, drying) the dew point [estimated:
   * 3 °C below the dew point for a minute leaves ≈ 0.1 g] */
  dewRate: 5.5e-7,
  /** latent heat of condensation near 20–25 °C, J/kg [textbook 2.45 × 10⁶] */
  condensationHeat: 2.45e6,

  /** the calorimeter: same copper can as exp26 [brief: 50–80 g] */
  calorimeterMass: [0.05, 0.08] as const,

  // ---- what counts as a mistake (tags) ----
  /** a piece added while the one before still had more than this share of its mass [sheet:
   * add the next piece once the previous one has melted] */
  tooFastShare: 0.3,
  /** pieces floating for longer than this in total → floating_ice, s [estimated] */
  floatingTagS: 40,
  /** no stirring for longer than this while ice is in → poor_stirring, s [estimated, as exp26] */
  poorStirringGap: 30,
  /** lid off for longer than this during a trial → lid_off, s [estimated] */
  lidOffTagS: 60,
  /** dew left on the wall at weighing, kg → dew_on_wall [estimated] */
  dewTagMass: 0.00002,
  /** |(θ₁ − θ) − (θ − θ₂)| above this → unbalanced_range, °C [estimated; sheet: 5 above, 5 below] */
  unbalancedTagC: 2,
} as const;
