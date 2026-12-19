/**
 * Parameters of the metre bridge (sheet 33; the bridge is reused by sheet 34). Each value is
 * labelled: [sheet] from the teacher's lab sheet, [textbook] from standard data, [estimated]
 * chosen to behave like a school bench (to be checked with the teacher, Q22).
 */
export const BRIDGE_PARAMS = {
  /** the unknown resistance, Ω [sheet: above 1 Ω; estimated: school coils] */
  unknownR: [2, 9] as const,
  /** resistance of the 100 cm bridge wire, Ω [estimated: constantan, SWG 22–24] */
  wireOhms: [1.5, 3] as const,
  /** extra resistance at each end (solder, strip joint), in cm of wire [estimated] */
  endCm: [0.2, 1.2] as const,
  /** a copper strip joining the gaps, Ω [estimated] */
  stripOhms: 0.002,
  /** Leclanché cell [textbook: 1.5 V, r ≈ 1 Ω] */
  cellE: [1.45, 1.55] as const,
  cellR: [0.6, 1.2] as const,
  /** the cell's emf falls while it delivers current (polarisation), V per (A·s) [estimated] */
  polarisation: 0.002,
  /** and recovers with this time constant when the key is open, s [estimated] */
  recoveryTau: 90,
  /** the emf never falls below this share of its start [estimated] */
  minEShare: 0.7,
  /** a closed plug key, Ω [estimated] */
  keyOhms: 0.02,
  /** centre-zero galvanometer: coil resistance, Ω, and divisions per ampere [estimated: 10 µA/div] */
  galvoOhms: 50,
  divPerAmp: 1e5,
  /** the scale's last division each side */
  fullScale: 30,
  /** protective resistor in series with the galvanometer (k₁ open), Ω [estimated] */
  protectOhms: 2000,
  /** needle: period and damping ratio [estimated] */
  needlePeriod: 1.2,
  needleDamping: 0.6,
  /** a pressed jockey with the needle driven past this many full scales slams it */
  slamFactor: 2,
  /** each cm the jockey is dragged while pressed wears the wire there by this share [estimated] */
  wearPerDrag: 0.004,
  /** the plug-type resistance box's coils, Ω (a plug pulled out puts its coil in) [estimated] */
  boxCoils: [0.1, 0.2, 0.2, 0.5, 1, 2, 2, 5, 10, 20, 50] as const,
  /** mistakes */
  tags: {
    /** k₂ closed this long at a stretch: the cell runs down, s [sheet: close it only to balance] */
    cellOnS: 120,
    /** a balance point closer to an end than this, cm [sheet: keep it near the middle] */
    nearEndCm: 30,
    /** the jockey dragged further than this while pressed, cm */
    dragCm: 1,
    /** l read further than this from the balance point, cm */
    offBalanceCm: 0.3,
  },
} as const;

/** fixed time step of the bridge model, s */
export const BRIDGE_DT = 0.01;
