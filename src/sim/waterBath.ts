/**
 * A water bath on a tripod heated by a Bunsen burner, with a stirrer and something immersed in
 * it (sheet 34's coil, sheet 25's gas bulb). Shared by sheets 34 and 25.
 *
 * The bath is one lumped body heated by the flame (off, a small flame that holds the
 * temperature, or full) and cooled to the room. Without stirring the water layers: the top,
 * where the thermometer bulb is, runs ahead of the middle, where the immersed body is. The body
 * follows the water around it with a time constant (short when stirred) and the thermometer
 * with its own. So a reading taken while the bath heats finds the body cooler than the
 * thermometer says, and while it cools the opposite: hence the sheets' rising and falling mean.
 *
 * Pure TypeScript: the owner calls step(dt, t) on its fixed step.
 */

export type Flame = 'off' | 'hold' | 'high';

export interface BathParams {
  /** heat capacity of water and beaker, J/K */
  bathJPerK: number;
  /** heat the full flame puts into the water, W */
  flameW: number;
  /** heat loss, W per K above the room */
  lossWPerK: number;
  /** the immersed body follows the water with this time constant, s */
  bodyTau: { stirred: number; still: number };
  /** the thermometer's time constant, s */
  thermoTau: number;
  /** layering: grows by this, °C per joule of flame heat, mixes with the time constant, s */
  layerPerJ: number;
  layerTau: { stirred: number; still: number };
  /** one tap of the stirrer stirs for this long, s */
  stirS: number;
}

export interface BathLog {
  /** full flame and no stirring: this stretch and the longest, s */
  stillHeatRun: number;
  longestStillHeat: number;
  /** taps of the stirrer */
  stirs: number;
}

export interface BathState {
  /** mean water temperature, °C */
  water: number;
  /** top minus middle of the water (layering), °C */
  layer: number;
  /** the immersed body (coil, gas) and the thermometer's bulb, °C */
  body: number;
  thermo: number;
  flame: Flame;
  /** stirring until this time, s */
  stirUntil: number;
  /** flame heat in and heat lost, J (for the energy check) */
  heatIn: number;
  heatLost: number;
  log: BathLog;
}

export function freshBath(room: number): BathState {
  return {
    water: room,
    layer: 0,
    body: room,
    thermo: room,
    flame: 'off',
    stirUntil: 0,
    heatIn: 0,
    heatLost: 0,
    log: { stillHeatRun: 0, longestStillHeat: 0, stirs: 0 },
  };
}

export class WaterBath {
  state: BathState;

  constructor(
    readonly P: BathParams,
    readonly room: number,
  ) {
    this.state = freshBath(room);
  }

  stirring(t: number): boolean {
    return t < this.state.stirUntil;
  }

  setFlame(f: Flame): void {
    this.state.flame = f;
  }

  /** One tap of the stirrer at time t: stirs for a few seconds. */
  stir(t: number): void {
    this.state.stirUntil = Math.max(this.state.stirUntil, t) + this.P.stirS;
    this.state.log.stirs++;
  }

  /** Heat the flame gives now, W (the small flame matches the loss, so the bath holds). */
  flamePower(): number {
    const b = this.state;
    if (b.flame === 'high') return this.P.flameW;
    if (b.flame === 'hold') return Math.max(0, this.lossPower());
    return 0;
  }

  lossPower(): number {
    return this.P.lossWPerK * (this.state.water - this.room);
  }

  /** How fast the thermometer moves now, °C per minute. */
  thermoRate(): number {
    const b = this.state;
    return ((b.water + b.layer / 2 - b.thermo) / this.P.thermoTau) * 60;
  }

  step(dt: number, t: number): void {
    const P = this.P;
    const b = this.state;
    const stirred = this.stirring(t);
    const pin = this.flamePower();
    const pout = this.lossPower();
    b.water += ((pin - pout) / P.bathJPerK) * dt;
    b.heatIn += pin * dt;
    b.heatLost += pout * dt;
    const layerTau = stirred ? P.layerTau.stirred : P.layerTau.still;
    b.layer += (P.layerPerJ * pin - b.layer / layerTau) * dt;
    const top = b.water + b.layer / 2;
    const middle = b.water - b.layer / 2;
    const bodyTau = stirred ? P.bodyTau.stirred : P.bodyTau.still;
    b.body += ((middle - b.body) / bodyTau) * dt;
    b.thermo += ((top - b.thermo) / P.thermoTau) * dt;
    if (b.flame === 'high' && !stirred) {
      b.log.stillHeatRun += dt;
      b.log.longestStillHeat = Math.max(b.log.longestStillHeat, b.log.stillHeatRun);
    } else b.log.stillHeatRun = 0;
  }
}
