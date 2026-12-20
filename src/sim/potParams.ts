/**
 * Parameters of the potentiometer (sheets 35 and 37 share the rig). Each value is labelled:
 * [sheet] from the teacher's lab sheet, [textbook] from standard data, [estimated] chosen to
 * behave like a school bench (to be checked with the teacher, Q18 and Q25).
 */
export const POT_PARAMS = {
  /** the wire: four 1 m wires joined at alternate ends, cm [sheet 37: "a wire of 4 m–5 m"] */
  wireCm: 400,
  /** its resistance end to end, Ω [sheet 35: "20 Ω"; estimated spread] */
  wireOhms: [19, 21] as const,
  /** extra resistance at each end (terminal, joint), in cm of wire [estimated] */
  endCm: [0.1, 0.6] as const,
  /** the driver: a 2 V lead–acid accumulator [sheet: 2 V; textbook: 2.0–2.1 V, r ≈ 0.05 Ω] */
  accE: [2.02, 2.08] as const,
  accR: [0.03, 0.08] as const,
  /** the larger driver of sheet 35's graph method: two accumulators in series [sheet: "a driver
   * cell with a large emf"] */
  bigE: 2,
  /** the accumulator's emf falls by this per coulomb it delivers, V/C [estimated: ≈ 0.1 % in an
   * hour at 0.1 A] */
  accDrainPerC: 5e-6,
  /** and recovers with this time constant while its key is open, s [estimated] */
  accRecoveryTau: 3600,
  /** Leclanché cell [textbook: 1.5 V] and its internal resistance, Ω [estimated: a cell that has
   * been used a while, so sheet 37's graph is readable; Q18] */
  leclE: [1.45, 1.55] as const,
  leclR: [1.5, 3] as const,
  /** Daniell cell [textbook: 1.08–1.10 V; r estimated] */
  danE: [1.07, 1.1] as const,
  danR: [2, 5] as const,
  /** a delivering cell's emf falls (polarisation), V per (A·s) [estimated] */
  polarisation: 5e-4,
  /** and recovers with this time constant when no current flows, s [estimated] */
  recoveryTau: 60,
  /** the emf never falls below this share of its start [estimated] */
  minEShare: 0.9,
  /** the cell warms while it delivers and its r rises, Ω per (A²·s) [sheet 37: "the cell heats
   * and its internal resistance may increase"; size estimated] */
  heating: 0.05,
  /** and r falls back with this time constant, s [estimated] */
  coolTau: 120,
  /** a closed key, Ω [estimated] */
  keyOhms: 0.01,
  /** centre-zero galvanometer: coil resistance, Ω, and divisions per ampere [estimated: 25 µA a
   * division, so the far ends pin the needle but do not slam it while protected] */
  galvoOhms: 50,
  divPerAmp: 4e4,
  fullScale: 30,
  /** the protective resistor, Ω [sheet: "about 1000 Ω"] */
  protectOhms: 1000,
  /** needle: period and damping ratio [estimated] */
  needlePeriod: 1.2,
  needleDamping: 0.6,
  /** unprotected, a needle driven past this many full scales slams against its stop */
  slamFactor: 2,
  /** each cm the jockey is dragged while pressed wears the wire there by this share [estimated] */
  wearPerDrag: 0.004,
  /** sheet 37's resistance box (0–50 Ω), its coils, Ω [sheet: 0–50 Ω; coils estimated] */
  boxCoils: [1, 2, 2, 5, 10, 10, 20] as const,
  /** mistakes */
  tags: {
    /** the jockey dragged further than this while pressed, cm */
    dragCm: 1,
    /** l read further than this from the balance point, cm */
    offBalanceCm: 0.3,
    /** a cell kept delivering current this long at a stretch, s [sheet 37: close k₁ only while
     * balancing] */
    loadOnS: 30,
  },
} as const;

/** fixed time step of the potentiometer model, s */
export const POT_DT = 0.01;
