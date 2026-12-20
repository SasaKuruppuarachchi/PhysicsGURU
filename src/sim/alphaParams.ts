/**
 * Parameters of sheet 34 (temperature coefficient of resistance α with a metre bridge): an
 * insulated coil in a stirred water bath heated by a Bunsen burner, in the left gap of the
 * bridge of sheet 33, the resistance box in the right gap. Each value is labelled: [sheet] from
 * the teacher's lab sheet, [textbook] from standard data, [estimated] chosen to behave like a
 * school bench (to be checked with the teacher, Q24).
 */
export const ALPHA_PARAMS = {
  /** the coil's resistance at 0 °C, Ω [sheet: "about 100 Ω" of insulated wire; estimated spread] */
  coilR0: [80, 95] as const,
  /** temperature coefficient of resistance, per °C [textbook: copper 0.0039–0.0043] */
  alpha: [0.0039, 0.0043] as const,
  /** the plug box's coils, Ω (up to 210 Ω in 1 Ω steps) [estimated] */
  coils: [1, 2, 2, 5, 10, 20, 20, 50, 100] as const,
  /** room temperature, °C [estimated: a Sri Lankan school lab; below the sheet's first 30 °C] */
  roomTemp: [26, 28.5] as const,
  /** heat capacity of the bath: 600 g of water and a 200 g glass beaker, J/K [textbook c] */
  bathJPerK: 0.6 * 4186 + 0.2 * 840,
  /** heat the full flame puts into the water through the gauze, W [estimated] */
  flameW: 300,
  /** heat loss of the open, stirred beaker, W per K above the room [estimated: 600 ml cools
   * from 70 to 60 °C in about 5 min] */
  lossWPerK: 2.4,
  /** the coil follows the water with this time constant, s (stirred, still) [estimated:
   * insulated wire on a wooden frame] */
  coilTau: { stirred: 20, still: 120 },
  /** the thermometer's time constant, s [estimated] */
  thermoTau: 5,
  /**
   * Without stirring the water layers: the top (thermometer) warms ahead of the middle (coil).
   * The difference grows by this, °C per joule of flame heat, and mixes away with the time
   * constant (stirred, still), s [estimated: about 2 °C under the full flame, unstirred].
   */
  layerPerJ: 2.8e-5,
  layerTau: { stirred: 8, still: 240 },
  /** one tap of the stirrer stirs for this long, s */
  stirS: 5,
  /** thermometer: 0–100 °C with 0.5 °C divisions [sheet] */
  thermoDivision: 0.5,
  /** the temperatures of the readings, °C (θR is the room) [sheet: the calculation table] */
  targets: [30, 40, 50, 60, 70] as const,
  /** mistakes */
  tags: {
    /** l read while the coil is this far behind the water, °C */
    coilLagC: 0.5,
    /** l read while the thermometer moves faster than this, °C per minute */
    changingCPerMin: 1,
    /** heating with the flame up and no stirring for this long at a stretch, s */
    stillHeatS: 60,
  },
} as const;

/** fixed time step of the model, s (the bridge's) */
export const ALPHA_DT = 0.01;
