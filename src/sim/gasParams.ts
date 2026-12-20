/**
 * Parameters of sheet 25 (the pressure law at constant volume, γV): a glass bulb of dry air in a
 * water bath heated by a Bunsen burner, joined by a capillary to the closed limb CD of a
 * mercury manometer with a fixed pointer P; the open limb M slides up and down a vertical
 * metre rule. Each value is labelled: [sheet] from the teacher's lab sheet, [textbook] from
 * standard data, [estimated] chosen to behave like a school bench (to be checked, Q29).
 */
export const GAS_PARAMS = {
  /** room temperature, °C [estimated: a Sri Lankan school lab, below the first 30 °C] */
  roomTemp: [26, 28.5] as const,
  /** the barometer, mmHg [estimated: near sea level] */
  atmosphere: [748, 764] as const,
  /** the bath: about 1 litre of water in a glass beaker, J/K [textbook c] */
  bathJPerK: 1.0 * 4186 + 0.3 * 840,
  /** the full flame through the gauze, W [estimated] */
  flameW: 420,
  /** heat loss of the open, stirred beaker, W per K above the room [estimated] */
  lossWPerK: 3.0,
  /** the gas follows the water with this time constant, s (stirred, still) [estimated: air in
   * a thin glass bulb] */
  gasTau: { stirred: 40, still: 200 },
  /** the thermometer's time constant, s [estimated] */
  thermoTau: 5,
  /** layering without stirring (as sheet 34) [estimated] */
  layerPerJ: 2.4e-5,
  layerTau: { stirred: 8, still: 240 },
  /** one tap of the stirrer stirs for this long, s */
  stirS: 5,
  /** the bulb's volume, cm³ [estimated: a school constant-volume bulb] */
  bulbCm3: [55, 70] as const,
  /** the dead space outside the bath (capillary and CD above P), at room temperature, cm³
   * [estimated: a 1 mm bore capillary; sheet note 3 asks for it to be small] */
  deadCm3: [0.35, 0.6] as const,
  /** cubic expansivity of the bulb's glass, per K [textbook: soda glass ≈ 2.7 × 10⁻⁵] */
  glassBeta: 2.7e-5,
  /** inner cross-sections of the closed limb CD and the open limb M, cm² [estimated: 8 mm bore] */
  closedCm2: 0.5,
  openCm2: 0.5,
  /** the pointer P's tip on the vertical rule, mm */
  pointerMm: 300,
  /** at the room temperature, with mercury at P, M stands this far above C, mm [estimated: the
   * bulb sealed a little above atmospheric pressure, so the intercept is positive as drawn] */
  sealedAboveMm: [60, 110] as const,
  /** mercury above P by this much is in the capillary: the reading is spoilt, mm */
  capillaryAboveMm: 25,
  /** the open limb's travel on the stand, mm on the rule */
  limbRange: [100, 900] as const,
  /** thermometer: 0–110 °C with 0.5 °C divisions [sheet: 0.5 °C markings] */
  thermoDivision: 0.5,
  /** the rule beside the manometer: 1 mm divisions [sheet: metre rule] */
  ruleDivision: 1,
  /** the temperatures of the readings, °C [sheet: six columns, every 10 °C] */
  targets: [30, 40, 50, 60, 70, 80] as const,
  /** mistakes */
  tags: {
    /** a reading with the mercury in C this far from P, mm (0.5: a 1 mm gap shows in the zoom) */
    offMarkMm: 0.5,
    /** the gas this far behind the thermometer at a reading, °C */
    gasLagC: 0.5,
    /** the thermometer moving faster than this at a reading, °C per minute */
    changingCPerMin: 1,
    /** heating with the flame up and no stirring for this long at a stretch, s */
    stillHeatS: 60,
  },
} as const;

/** fixed time step of the model, s */
export const GAS_DT = 0.05;

/** the ideal gas's γV, per °C [textbook: 1/273.15] */
export const IDEAL_GAMMA = 1 / 273.15;
