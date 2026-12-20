/**
 * Model parameters for the dew point and relative humidity lab (teacher's sheet 30, NIE 2017
 * no. 29). Every value is labelled:
 *  [sheet]     given on the teacher's lab sheet or in the NIE handbook
 *  [textbook]  standard physical value
 *  [estimated] chosen to give realistic classroom behaviour; tune with the teacher
 */

export const DEW_PARAMS = {
  /** room temperature at the start, °C [brief: 29 °C with small variation] */
  roomTemp: { mean: 29, spread: 1.0 },
  /** room warming during the practical, °C per hour [estimated: a Sri Lankan school afternoon;
   * why the sheet reads the room before and after] */
  roomDrift: [0, 0.8] as const,
  /** the room warms by no more than this in all, °C [estimated: a long fast-forwarded wait must
   * not leave the water above an afternoon room] */
  roomDriftMax: 1.0,
  /** relative humidity at the start [estimated: Sri Lankan classroom, dew point 4–9 °C below
   * the room so a few pieces of ice reach it] */
  humidity: [0.6, 0.8] as const,
  /** tap water below the room by this much, °C [estimated] */
  tapBelowRoom: [0.5, 1.5] as const,
  /** piece masses, kg [estimated: small pieces, as sheet 28] */
  pieceMass: [0.001, 0.0025] as const,
  piecesPerTrial: 60,

  /** melting, as sheet 28 (src/sim/iceParams.ts) */
  meltCoefRef: 1.5,
  stillMeltFactor: 4,
  stirDecayTau: 8,

  /** calorimeter + water → room, W/K, on insulating supports, still air [estimated, as sheet 28] */
  lossCoefficient: [0.33, 0.48] as const,

  /** heat transfer water → inner wall, W m⁻² K⁻¹: stirred, and still [textbook: forced vs free
   * convection in water] */
  hWaterStirred: 500,
  hWaterStill: 100,
  /** heat transfer outer wall → air, W m⁻² K⁻¹: still air, and a fan blowing [textbook ranges
   * 5–10 and 20–40] */
  hAirStill: 8,
  hAirFan: 30,
  /** a fan multiplies the calorimeter's loss to the room by this [estimated] */
  fanLossFactor: 2.5,
  /** the wall follows its steady temperature with this time constant, s: stirred, and still
   * [estimated: thin copper wall, boundary layer] */
  wallTauStirred: 4,
  wallTauStill: 25,

  /** dew film growth, kg s⁻¹ kPa⁻¹ of (p_air − p_sat(wall)) [estimated: 0.3 °C below the dew
   * point makes the film just visible in ≈ 20 s] */
  filmRate: 1e-5,
  /** a fan doubles the exchange of vapour with the wall [estimated] */
  fanFilmFactor: 2,
  /** film mass at which the wall starts to look dull beside the polished reference, kg [estimated] */
  filmVisible: 1e-5,
  /** latent heat of condensation near 20–25 °C, J/kg [textbook 2.45 × 10⁶] */
  condensationHeat: 2.45e6,

  /** one breath on the wall leaves this much film, kg [estimated: dulls it at once] */
  breathFilm: 3e-5,
  /** breath film above the dew point evaporates with this time constant, s [estimated] */
  breathTau: 3,

  /** the calorimeter [brief: 50–80 g] */
  calorimeterMass: [0.05, 0.08] as const,

  // ---- what counts as a mistake (tags) ----
  /** a piece added while the one before still had more than this share of its mass [sheet:
   * add the next piece once the previous one has melted] */
  tooFastShare: 0.3,
  /** no stirring for longer than this while cooling or warming → poor_stirring, s [estimated] */
  poorStirringGap: 30,
  /** the fan on for longer than this during a trial → fan_on, s [sheet: no fans or air
   * conditioning] */
  fanTagS: 10,
  /** T₂ read more than this after the film became visible → film_late, s (simulated) [estimated] */
  lateAfterS: 25,
  /** T₂ read with less than this share of the visible film → film_not_yet [estimated] */
  earlyShare: 0.5,
} as const;
