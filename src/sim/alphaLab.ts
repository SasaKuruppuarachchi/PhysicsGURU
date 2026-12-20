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

export type Flame = 'off' | 'hold' | 'high';

export interface AlphaHidden {
  /** the coil at 0 °C, Ω, and its α, per °C */
  R0: number;
  alpha: number;
  /** room temperature, °C */
  room: number;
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
  /** the coil and the thermometer's bulb, °C */
  coil: number;
  thermo: number;
  flame: Flame;
  /** stirring until this time, s */
  stirUntil: number;
  /** flame heat in and heat lost, J (for the energy check) */
  heatIn: number;
  heatLost: number;
  log: BathLog;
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
  bath: BathState;

  constructor(cfg: { seed: number }) {
    const h = draw(cfg.seed);
    super({ seed: cfg.seed, coils: P.coils, boxGap: 'right', unknownR: coilR(h, h.room) });
    this.coil = h;
    this.bath = {
      water: h.room,
      layer: 0,
      coil: h.room,
      thermo: h.room,
      flame: 'off',
      stirUntil: 0,
      heatIn: 0,
      heatLost: 0,
      log: { stillHeatRun: 0, longestStillHeat: 0, stirs: 0 },
    };
  }

  get stirring(): boolean {
    return this.state.t < this.bath.stirUntil;
  }

  setFlame(f: Flame): void {
    this.bath.flame = f;
  }

  /** One tap of the stirrer: stirs for a few seconds. */
  stir(): void {
    this.bath.stirUntil = Math.max(this.bath.stirUntil, this.state.t) + P.stirS;
    this.bath.log.stirs++;
  }

  /** Heat the flame gives now, W (the small flame matches the loss, so the bath holds). */
  flamePower(): number {
    const b = this.bath;
    if (b.flame === 'high') return P.flameW;
    if (b.flame === 'hold') return Math.max(0, this.lossPower());
    return 0;
  }

  lossPower(): number {
    return P.lossWPerK * (this.bath.water - this.coil.room);
  }

  /** How fast the thermometer moves now, °C per minute. */
  thermoRate(): number {
    const b = this.bath;
    return ((b.water + b.layer / 2 - b.thermo) / P.thermoTau) * 60;
  }

  override step(): void {
    const b = this.bath;
    const dt = this.dt;
    const stirred = this.stirring;
    const pin = this.flamePower();
    const pout = this.lossPower();
    b.water += ((pin - pout) / P.bathJPerK) * dt;
    b.heatIn += pin * dt;
    b.heatLost += pout * dt;
    const layerTau = stirred ? P.layerTau.stirred : P.layerTau.still;
    b.layer += (P.layerPerJ * pin - b.layer / layerTau) * dt;
    const top = b.water + b.layer / 2;
    const middle = b.water - b.layer / 2;
    const coilTau = stirred ? P.coilTau.stirred : P.coilTau.still;
    b.coil += ((middle - b.coil) / coilTau) * dt;
    b.thermo += ((top - b.thermo) / P.thermoTau) * dt;
    if (b.flame === 'high' && !stirred) {
      b.log.stillHeatRun += dt;
      b.log.longestStillHeat = Math.max(b.log.longestStillHeat, b.log.stillHeatRun);
    } else b.log.stillHeatRun = 0;
    this.setUnknown(coilR(this.coil, b.coil));
    super.step();
  }

  /** What is wrong with reading l now (the coil behind the thermometer, the bath moving). */
  readingTags(): MistakeTag[] {
    const b = this.bath;
    const tags: MistakeTag[] = [];
    if (Math.abs(b.coil - b.thermo) > P.tags.coilLagC) tags.push('coil_lagging');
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
    if (a.bath) this.bath = structuredClone(a.bath);
  }
}
