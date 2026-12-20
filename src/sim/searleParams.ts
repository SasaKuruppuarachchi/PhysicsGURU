/**
 * Parameters of Searle's method for the thermal conductivity of a metal (teacher's sheet 31).
 * Each value is labelled [sheet] (the lab sheet), [textbook] or [estimated] (chosen so that the
 * readings land where a school rig gives them: θ₁ − θ₂ ≈ 10 K, θ₃ − θ₄ ≈ 5 K, a few hundred grams
 * of water in one to two minutes).
 */
export const SEARLE_PARAMS = {
  /** room temperature, °C [estimated: a Sri Lankan lab] */
  roomTemp: { mean: 29, spread: 1 },
  /** tap water below the room, °C [estimated] */
  tapBelowRoom: [1, 2.5] as const,

  // ---------- the rod ----------
  /** thermal conductivity of the rod, W m⁻¹ K⁻¹ [textbook: copper ≈ 385; a school rod's alloy
   * varies] */
  conductivity: [375, 395] as const,
  /** density and specific heat capacity of copper [textbook] */
  density: 8960,
  specificHeat: 385,
  /** mean diameter, m [estimated: sheet 31 "cylindrical", 3.5 cm – 4 cm] */
  diameter: [0.035, 0.04] as const,
  /** the diameter varies along the rod by up to this share (sheet note 3) [estimated] */
  diameterSpread: 0.0015,
  /** length outside the steam chamber, m [sheet note 8: about 20 cm] */
  length: 0.2,
  /** the coil is wound on the last this much of the rod, m [estimated] */
  coilLength: 0.05,
  /** the first hole (T₁) this far from the chamber, m [estimated] */
  hole1: 0.025,
  /** the holes' spacing d, m [sheet note 2: about 10 cm] with a small spread [estimated] */
  holeSpacing: { mean: 0.1, spread: 0.0015 },
  /** finite-difference nodes along the rod [estimated: dx = 5 mm] */
  nodes: 41,
  /** heat lost through the lagging, W per metre of rod per K above the room [estimated: ≈ 1 % of
   * the flow] */
  laggingLoss: 0.06,

  // ---------- the steam chamber ----------
  /** heat capacity of the chamber, J/K [estimated] */
  chamberHeatCapacity: 250,
  /** conductance from the condensing steam into the rod's end, W/K [estimated] */
  chamberToRod: 20,
  /** the lagged chamber's loss to the room, W/K [estimated] */
  chamberLoss: 0.1,
  /** latent heat of the condensing steam, J/kg [textbook] */
  latentHeat: 2.26e6,

  // ---------- the coil and the constant-level tank ----------
  /** conductance from the rod's end through the coil's wall into the water, W/K [estimated] */
  coilConductance: 0.8,
  /** water held in the coil, kg [estimated] */
  coilWater: 0.03,
  /** flow through the coil for a head h: ṁ = c·√h, kg s⁻¹ m^-½ [estimated: 2 g/s at 2.5 cm] */
  flowCoefficient: 0.002 / Math.sqrt(0.025),
  /** the inlet this far below the tank's level, m [sheet note 6: 2 cm – 3 cm] */
  headRange: [0.02, 0.03] as const,
  /** heads the student can choose, m */
  headMin: 0.005,
  headMax: 0.06,
  headStep: 0.005,
  /** the tank's cross-section, m² (its level falls without the supply: about 1 cm in two
   * minutes) [estimated] */
  tankArea: 0.025,

  // ---------- instruments ----------
  /** thermometers in the holes with mercury: time constant, s [estimated] */
  thermoTauMercury: 12,
  /** without mercury: time constant, s, and the share of (T − room) the bulb misses [estimated] */
  thermoTauDry: 90,
  dryShortfall: 0.12,
  /** thermometers in the coil's water, time constant, s [estimated] */
  thermoTauWater: 8,
  /** the reading trend is smoothed over this, s */
  trendTau: 20,
  /** "steady": every thermometer moves less than this, K/s (0.1 °C a minute) [estimated] */
  steadyRate: 0.1 / 60,
  /** after a change of head or a new occasion the thermometers need this long to show it, s
   * [estimated: three trend time constants] */
  settleS: 60,
  /** empty beaker, kg [estimated] */
  beakerMass: [0.09, 0.12] as const,

  // ---------- mistake tags ----------
  /** the head this far outside the sheet's 2 cm – 3 cm while collecting → head_out_of_range, m */
  headTagMargin: 0.005,
  /** the head fell this much while collecting → level_falling, m */
  levelFallTag: 0.002,
} as const;
