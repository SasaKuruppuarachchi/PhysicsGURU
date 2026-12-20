/**
 * A steam generator (a can half full of water on a tripod over a Bunsen burner) with a pressure
 * tube and a delivery tube. Shared by sheets 29 (steam into a calorimeter) and 31 (steam through
 * Searle's chamber).
 *
 * The water is one lumped body heated by the flame and cooled to the room until it boils at
 * `boilC`; then the flame's spare heat makes steam. What reaches the end of the delivery tube is
 * a fixed share of it [estimated], so the rate at the jet is set by the flame:
 *   C·dT/dt = P_flame − k·(T − T_room)        (below boiling)
 *   ṁ = rate[flame]·(warm-up ramp)            (boiling)
 * The delivery tube (and sheet 29's steam trap) starts cold. Steam passing through warms it
 * (`warm` 0 → 1, after `warmGrams` of steam); while it is cold, water condensed in it is blown
 * out with the steam ("wet steam"). It cools again when no steam flows.
 * The pressure tube's lower end is under the water (sheet 29 note 3): the steam pushes water up
 * it to a height that grows with the rate squared. A strong flame drives it over the top, so
 * the generator boils over (sheet 29 important note 6) and the steam carries spray.
 *
 * Every value is labelled [sheet], [textbook] or [estimated]. Pure TypeScript.
 */

export type GenFlame = 'off' | 'low' | 'gentle' | 'high';
export const GEN_FLAMES: readonly GenFlame[] = ['off', 'low', 'gentle', 'high'];

export const GEN_PARAMS = {
  /** heat capacity of the water and the can, J/K [estimated: about 0.4 kg of water] */
  heatCapacity: 1900,
  /** heat the flame puts into the water, W [estimated: boils in ≈ 3 min on the gentle flame] */
  flameW: { off: 0, low: 450, gentle: 800, high: 1500 } as Record<GenFlame, number>,
  /** loss to the room, W/K [estimated] */
  lossWPerK: 2.5,
  /** boiling point at the room's pressure, °C [textbook: 100 °C at 760 mmHg] */
  boilC: 100,
  /** steam reaching the end of the delivery tube once boiling, g/s [estimated: 1–2 g in a
   * minute or two on the gentle flame, as the sheet's 1 g – 2 g] */
  rateGs: { off: 0, low: 0.014, gentle: 0.028, high: 0.06 } as Record<GenFlame, number>,
  /** the rate follows the flame with this time constant, s [estimated] */
  rateTau: 6,
  /** steam needed to warm the delivery tube (and trap) through, g [estimated: ≈ 40 s] */
  warmGrams: 1.1,
  /** the tube cools with this time constant when no steam flows, s [estimated] */
  coolTau: 150,
  /** "steady" (sheet 29 step 5: tube, trap and jet in a steady state) above this warmth */
  steadyWarm: 0.93,
  /** water carried in the steam from a cold tube, share of the steam's mass [estimated] */
  coldWetShare: 0.15,
  /** water in the pressure tube above the can's water at the gentle rate, m [estimated]; it
   * grows with (rate / gentle rate)² */
  headAtGentle: 0.05,
  /** the head follows with this time constant, s [estimated] */
  headTau: 4,
  /** the pressure tube's top is this far above the can's water, m [estimated] */
  tubeAbove: 0.22,
  /** spray carried while boiling over, share of the steam's mass [estimated] */
  boilOverWetShare: 0.06,
} as const;

export interface GenLog {
  /** seconds with water spurting from the pressure tube */
  boilOverS: number;
  /** steam made in all, g */
  steamGrams: number;
}

export interface GenState {
  /** water temperature, °C */
  temp: number;
  flame: GenFlame;
  /** steam leaving the delivery tube, g/s */
  rate: number;
  /** warmth of the delivery tube and trap, 0..1 */
  warm: number;
  /** water in the pressure tube above the can's water, m */
  head: number;
  log: GenLog;
}

export function freshGenerator(room: number): GenState {
  return {
    temp: room,
    flame: 'off',
    rate: 0,
    warm: 0,
    head: 0,
    log: { boilOverS: 0, steamGrams: 0 },
  };
}

export function isBoiling(g: GenState): boolean {
  return g.temp >= GEN_PARAMS.boilC - 1e-9;
}

/** Water spurts from the top of the pressure tube. */
export function isBoilingOver(g: GenState): boolean {
  return g.head >= GEN_PARAMS.tubeAbove;
}

/** Steam flows and the tube is warm through: what the sheets wait for. */
export function isSteady(g: GenState): boolean {
  return g.rate > 0.5 * GEN_PARAMS.rateGs.low && g.warm >= GEN_PARAMS.steadyWarm;
}

/** Water carried with the steam, as a share of its mass. */
export function wetShare(g: GenState): number {
  const cold = GEN_PARAMS.coldWetShare * (1 - g.warm);
  return cold + (isBoilingOver(g) ? GEN_PARAMS.boilOverWetShare : 0);
}

/** One step of `dt` s. Returns the steam (dry, g) and the water carried with it (g). */
export function stepGenerator(
  g: GenState,
  dt: number,
  room: number,
): { steam: number; water: number } {
  const P = GEN_PARAMS;
  let target = 0;
  if (g.temp < P.boilC) {
    g.temp += ((P.flameW[g.flame] - P.lossWPerK * (g.temp - room)) / P.heatCapacity) * dt;
    if (g.temp >= P.boilC) g.temp = P.boilC;
  } else {
    // the flame must at least cover the loss to keep it boiling
    const spare = P.flameW[g.flame] - P.lossWPerK * (P.boilC - room);
    if (spare <= 0) g.temp += (spare / P.heatCapacity) * dt;
    else target = P.rateGs[g.flame];
  }
  g.rate += ((target - g.rate) / P.rateTau) * dt;
  if (g.rate < 1e-6 && target === 0) g.rate = 0;
  const headTarget = P.headAtGentle * (g.rate / P.rateGs.gentle) ** 2;
  g.head += ((headTarget - g.head) / P.headTau) * dt;
  if (isBoilingOver(g)) g.log.boilOverS += dt;

  const grams = g.rate * dt;
  const wet = wetShare(g);
  if (grams > 0) g.warm = Math.min(1, g.warm + grams / P.warmGrams);
  else g.warm -= (g.warm / P.coolTau) * dt;
  g.log.steamGrams += grams;
  return { steam: grams * (1 - wet), water: grams * wet };
}
