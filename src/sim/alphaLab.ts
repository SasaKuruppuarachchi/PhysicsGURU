/**
 * Sheet 34: the metre bridge of sheet 33 with an insulated coil in a water bath in the left gap
 * and the resistance box in the right gap. The coil's resistance is R₀(1 + αθ_coil).
 *
 * The bath is one lumped body heated by the Bunsen flame (off, a small flame that holds the
 * temperature, or full) and cooled to the room. Without stirring the water layers: the top,
 * where the thermometer bulb is, runs ahead of the middle, where the coil is. The coil follows
 * the water around it with a time constant (short when stirred) and the thermometer with its
 * own. So readings taken while the bath is heating give a coil cooler than the thermometer says
 * (l too small), and readings while it cools the opposite: the sheet's rising and falling mean.
 *
 * Fixed step, deterministic from the seed. Pure TypeScript.
 */
import { createRng } from './rng';
import { MetreBridgeLab, type BridgeSnapshot } from './bridgeLab';
import { ALPHA_PARAMS as P } from './alphaParams';
import type { MistakeTag } from './mistakes';
import { WaterBath, type BathState, type Flame } from './waterBath';

export type { Flame } from './waterBath';

export interface AlphaHidden {
  /** the coil at 0 °C, Ω, and its α, per °C */
  R0: number;
  alpha: number;
  /** room temperature, °C */
  room: number;
  /** the leads to the coil, which stay at room temperature, Ω [default 0] */
  leads?: number;
}

export interface AlphaSnapshot extends BridgeSnapshot {
  coil: AlphaHidden;
  bath: BathState;
}

function draw(seed: number): AlphaHidden {
  const r = createRng(seed).fork('alpha');
  return {
    R0: Math.round(r.uniform(P.coilR0[0], P.coilR0[1]) * 100) / 100,
    alpha: Math.round(r.uniform(P.alpha[0], P.alpha[1]) * 1e6) / 1e6,
    room: Math.round(r.uniform(P.roomTemp[0], P.roomTemp[1]) * 10) / 10,
  };
}

/** The coil's resistance at θ, Ω. */
export function coilR(h: AlphaHidden, theta: number): number {
  return h.R0 * (1 + h.alpha * theta);
}

export class AlphaLab extends MetreBridgeLab {
  coil: AlphaHidden;
  /** the water bath (shared with sheet 25); `bath` is its state, the coil its immersed body */
  water: WaterBath;

  constructor(cfg: { seed: number }) {
    const h = draw(cfg.seed);
    super({ seed: cfg.seed, coils: P.coils, boxGap: 'right', unknownR: coilR(h, h.room) });
    this.coil = h;
    this.water = new WaterBath({ ...P, bodyTau: P.coilTau }, h.room);
  }

  get bath(): BathState {
    return this.water.state;
  }

  get stirring(): boolean {
    return this.water.stirring(this.state.t);
  }

  setFlame(f: Flame): void {
    this.water.setFlame(f);
  }

  /** One tap of the stirrer: stirs for a few seconds. */
  stir(): void {
    this.water.stir(this.state.t);
  }

  flamePower(): number {
    return this.water.flamePower();
  }

  lossPower(): number {
    return this.water.lossPower();
  }

  /** How fast the thermometer moves now, °C per minute. */
  thermoRate(): number {
    return this.water.thermoRate();
  }

  override step(): void {
    this.water.step(this.dt, this.state.t);
    this.setUnknown(coilR(this.coil, this.bath.body) + (this.coil.leads ?? 0));
    super.step();
  }

  /** What is wrong with reading l now (the coil behind the thermometer, the bath moving). */
  readingTags(): MistakeTag[] {
    const b = this.bath;
    const tags: MistakeTag[] = [];
    if (Math.abs(b.body - b.thermo) > P.tags.coilLagC) tags.push('coil_lagging');
    if (Math.abs(this.thermoRate()) > P.tags.changingCPerMin) tags.push('temp_changing');
    return tags;
  }

  override mistakes(): MistakeTag[] {
    const tags = super.mistakes();
    if (this.bath.log.longestStillHeat > P.tags.stillHeatS) tags.push('poor_stirring');
    return tags;
  }

  override snapshot(): AlphaSnapshot {
    return { ...super.snapshot(), coil: { ...this.coil }, bath: structuredClone(this.bath) };
  }

  override restore(s: BridgeSnapshot): void {
    super.restore(s);
    const a = s as Partial<AlphaSnapshot>;
    if (a.coil) this.coil = { ...a.coil };
    // the bath's losses go to the restored room
    this.water = new WaterBath(this.water.P, this.coil.room);
    if (a.bath) this.water.state = structuredClone(a.bath);
  }
}
