/**
 * Parameters of the optical bench (sheets 22(i) and 22(ii)). Each value is labelled: [sheet] from
 * the teacher's lab sheet, [textbook] from standard data, [estimated] chosen to behave like a
 * school bench (to be checked with the teacher, Q27).
 */
export const LENS_PARAMS = {
  /** the metre rule on the bench, cm [sheet] */
  ruleCm: 100,
  /** focal length magnitude of either lens, cm [sheet: choose 10–20 cm; estimated: 13–17] */
  focalCm: [13, 17] as const,
  /** the lens's optical centre is off the holder's index mark by up to this, cm [estimated] */
  centreOffsetCm: 0.15,
  /** each pin's tip leans off its stand's index mark by up to this, cm [estimated] */
  pinLeanCm: 0.05,
  /** the reading resolution of the rule, cm [sheet: Δu = Δv = 1 mm] */
  readCm: 0.1,
  /** the eye looks along the axis from this far behind the nearer pin, cm [estimated: 25–30 cm,
   * the least distance of distinct vision] */
  eyeBackCm: 28,
  /** the eye slider moves the eye this far either side of the axis, cm [estimated; further, the
   * ray from the eye to a real image near the eye misses the lens and the image is lost] */
  eyeSideCm: 2,
  /** two tips closer than this along the axis show no parallax the eye can see, cm
   * [estimated: 1′ of acuity at 30 cm with the eye moved 2 cm] */
  noParallaxCm: 0.1,
  /** mistakes */
  tags: {
    /** a coincidence declared with the tips further apart than this along the axis, cm */
    parallaxLeftCm: 0.5,
    /** the eye nearer than this to the pin it looks at, cm [sheet: least distance of distinct vision] */
    eyeTooCloseCm: 25,
  },
};
