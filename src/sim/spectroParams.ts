/**
 * Parameters of the spectrometer (sheets 21(i) and 21(ii)). Each value is labelled: [sheet] from
 * the teacher's lab sheet, [textbook] from standard data, [estimated] chosen to behave like a
 * school spectrometer (to be checked with the teacher, Q21).
 */
export const SPECTRO_PARAMS = {
  /** the main circular scale: one division, degrees [sheet: 0.5°] */
  mainDivDeg: 0.5,
  /** vernier divisions, and the main divisions they span [sheet: 30 over 29] */
  vernierDivs: 30,
  vernierSpan: 29,
  /** least count, arc-minutes [sheet: 0.5° − 29 × 0.5° / 30 = 1′] */
  leastCountMin: 1,
  /** instrument error quoted by the sheet, arc-minutes [sheet 21(ii): 0.5′] */
  instrumentErrMin: 0.5,

  /** prism angle A, degrees [sheet example 60°22′; estimated ±40′ about 60°] */
  prismAngleDeg: [59.33, 60.67] as const,
  /** refractive index for the sodium D line [textbook: crown 1.51–1.53, flint 1.57–1.65] */
  nSodium: [1.5, 1.65] as const,

  /** the vernier disc's centre is off the scale's centre by up to this, arc-minutes: V₁ and V₂
   * each read off by ±ecc·sin(…), their mean does not [estimated] */
  eccentricityMin: [0.8, 2.5] as const,

  /** telescope field of view: radius, degrees [estimated: school telescopes 3–5° wide] */
  fieldDeg: 2,
  /** the slit image's half height in the field, degrees [estimated] */
  slitHalfHeightDeg: 0.75,

  /** eyepiece draw, objective (telescope) and collimator focus: slider range, mm [estimated] */
  eyepieceMm: [0, 10] as const,
  focusMm: [0, 20] as const,
  /** the right settings are drawn from inside these ranges (never at a slider's end) */
  eyepieceStarMm: [3, 7] as const,
  focusStarMm: [6, 14] as const,
  /** in focus: within this of the right setting, mm (the depth of focus seen by eye) [estimated] */
  focusTolMm: 0.25,
  /** the cross-wires look sharp within this of the eyepiece's right draw, mm [estimated] */
  eyepieceTolMm: 0.2,
  /** a collimator off its parallel-light setting by 1 mm shifts an image seen through the prism
   * by this, arc-minutes (light not parallel: the faces see a spread of angles) [estimated] */
  nonParallelShiftMinPerMm: 2.5,

  /** slit width, mm [estimated: 0.02–0.8 on the jaws' screw] */
  slitMm: [0.02, 0.8] as const,
  /** narrow but bright: the slit within this range, mm [sheet: "narrow and sharp"; estimated] */
  slitGoodMm: [0.05, 0.2] as const,
  /** the collimator's focal length, mm: the slit's angular width is w / f [estimated] */
  collimatorFocalMm: 170,

  /** levelling screws: radius of their circle on the table, mm, and their travel, mm [estimated] */
  screwRadiusMm: 30,
  screwTravelMm: 1.5,
  /** the screws start up to this far from level, mm [estimated] */
  screwStartMm: 0.6,
  /** each refracting face leans off square to the table's top by up to this, arc-minutes
   * [estimated: polished prisms are square to a few minutes] */
  faceSquareMin: 6,
  /** an image is symmetric about the horizontal cross-wire within this, arc-minutes [estimated] */
  levelTolMin: 6,

  /** the cross-wire is on the image within this, arc-minutes [estimated: 1′ least count] */
  crosswireTolMin: 1,
  /** minimum deviation: the image within this of the turning point, arc-minutes [estimated] */
  minDevTolMin: 1,

  /** 21(i): the vernier V₁ passes 360° between P and Q in this share of attempts [estimated;
   * the sheet's example crosses] */
  crossingChance: 0.5,
  /** 21(ii): the angle of incidence on face AB where the prism is first placed, degrees
   * [estimated: well above minimum deviation, so the image visibly turns back] */
  placeIncidenceDeg: [64, 70] as const,
};
