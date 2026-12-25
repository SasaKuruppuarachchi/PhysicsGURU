/**
 * Sheet 25: the pressure law at constant volume. A glass bulb of dry air sits in the water bath
 * of sheet 34 (src/sim/waterBath.ts). A capillary joins it to the closed limb CD of a mercury
 * manometer with a fixed pointer P; the open limb M slides on a stand beside a vertical rule.
 *
 * The gas (a fixed amount, ideal) fills the bulb at the gas temperature θg, which follows the
 * water with a lag, and a small dead space outside the bath (the capillary, and CD above the
 * mercury) at the room temperature:
 *   p·[V_b(1 + β(θg − θR))/T_g + (V_d + A_C·(y_P − y_C))/T_R] = const
 * The mercury moves at once: p = h_atm + (y_M − y_C) (mmHg) and its volume is fixed,
 *   A_C·y_C + A_M·(y_M − H) = const,
 * where H is the open limb's position. Setting the mercury in C back to P keeps the volume
 * constant; h = y_M − y_C is what the student reads.
 *
 * Fixed step, deterministic from the seed. Pure TypeScript: rendering only reads the state.
 */
import { createRng } from './rng';
import { GAS_DT, GAS_PARAMS as P } from './gasParams';
import { WaterBath, type BathState, type Flame } from './waterBath';
import { roundTo } from './instruments';
import { svp } from './vapour';
import type { MistakeTag } from './mistakes';

export type { Flame } from './waterBath';

const K0 = 273.15;
/** 1 kPa in mmHg */
const MMHG_PER_KPA = 7.50062;

export interface GasHidden {
  room: number;
  /** the barometer, mmHg */
  atmosphere: number;
  bulbCm3: number;
  deadCm3: number;
  /** M above C at the room temperature with C at P, mm */
  sealedAboveMm: number;
  /** a drop of water was left in the bulb: its vapour, always saturated, pushes too ("What if?",
   * D94; never drawn from the seed) */
  wet?: boolean;
}

export interface GasLog {
  /** sim seconds the mercury spent in the capillary (above P by capillaryAboveMm) */
  capillaryS: number;
}

export interface GasState {
  t: number;
  /** the open limb's position on the stand, mm (its mercury level when C is at P at the room) */
  limb: number;
  log: GasLog;
}

export interface GasSnapshot {
  hidden: GasHidden;
  state: GasState;
  bath: BathState;
}

export interface Levels {
  /** mercury in the closed limb C and the open limb M, mm on the rule */
  c: number;
  m: number;
}

function draw(seed: number): GasHidden {
  const r = createRng(seed).fork('gas');
  const pick = (a: readonly [number, number], step: number) => roundTo(r.uniform(a[0], a[1]), step);
  return {
    room: pick(P.roomTemp, 0.1),
    atmosphere: pick(P.atmosphere, 0.5),
    bulbCm3: pick(P.bulbCm3, 0.1),
    deadCm3: pick(P.deadCm3, 0.01),
    sealedAboveMm: pick(P.sealedAboveMm, 1),
  };
}

export class GasLab {
  readonly dt: number;
  hidden: GasHidden;
  state: GasState;
  water: WaterBath;
  /** gas amount ∝ p·V/T at the start, mmHg·cm³/K */
  private amount: number;
  /** A_C·y_C + A_M·(y_M − H), cm²·mm */
  private mercury: number;

  /** `hidden`: chosen instead of drawn from the seed ("What if?", D94) */
  constructor(cfg: { seed: number; dt?: number; hidden?: Partial<GasHidden> }) {
    this.dt = cfg.dt ?? GAS_DT;
    this.hidden = { ...draw(cfg.seed), ...cfg.hidden };
    const h = this.hidden;
    this.water = this.makeBath();
    this.state = { t: 0, limb: P.pointerMm + h.sealedAboveMm, log: { capillaryS: 0 } };
    this.amount = this.sealedAmount();
    this.mercury = P.closedCm2 * P.pointerMm;
  }

  /** the pressure of the vapour over a drop left in the bulb, mmHg (none in dry air) */
  private vapour(theta: number): number {
    return this.hidden.wet ? svp(theta) * MMHG_PER_KPA : 0;
  }

  private sealedAmount(): number {
    const h = this.hidden;
    const air = h.atmosphere + h.sealedAboveMm - this.vapour(h.room);
    return air * ((h.bulbCm3 + h.deadCm3) / (h.room + K0));
  }

  private makeBath(): WaterBath {
    return new WaterBath({ ...P, bodyTau: P.gasTau }, this.hidden.room);
  }

  get bath(): BathState {
    return this.water.state;
  }
  get stirring(): boolean {
    return this.water.stirring(this.state.t);
  }
  /** the gas temperature, °C */
  get gasTemp(): number {
    return this.bath.body;
  }

  setFlame(f: Flame): void {
    this.water.setFlame(f);
  }
  stir(): void {
    this.water.stir(this.state.t);
  }
  /** Move the open limb to H, mm on the stand (clamped to its travel). */
  setLimb(H: number): void {
    this.state.limb = Math.max(P.limbRange[0], Math.min(P.limbRange[1], Math.round(H * 10) / 10));
  }

  /** p of the gas for mercury in C at y_C, from the gas side, mmHg */
  private gasPressure(yC: number, theta = this.gasTemp): number {
    const h = this.hidden;
    const tg = theta + K0;
    const tr = h.room + K0;
    const bulb = h.bulbCm3 * (1 + P.glassBeta * (theta - h.room));
    const dead = h.deadCm3 + (P.closedCm2 * (P.pointerMm - yC)) / 10;
    return this.amount / (bulb / tg + Math.max(1e-6, dead) / tr) + this.vapour(theta);
  }

  /** the mercury's levels now (it settles at once). */
  levels(): Levels {
    const { atmosphere } = this.hidden;
    const H = this.state.limb;
    const yM = (yC: number) => H + (this.mercury - P.closedCm2 * yC) / P.openCm2;
    // the manometer's pressure falls and the gas's rises as y_C rises: one crossing
    const f = (yC: number) => atmosphere + yM(yC) - yC - this.gasPressure(yC);
    let lo = P.pointerMm - 600;
    let hi = P.pointerMm + 60;
    if (f(hi) > 0) return { c: hi, m: yM(hi) };
    for (let i = 0; i < 50; i++) {
      const mid = (lo + hi) / 2;
      if (f(mid) > 0) lo = mid;
      else hi = mid;
    }
    const c = (lo + hi) / 2;
    return { c, m: yM(c) };
  }

  /** M above C, mm (what the student reads as h) */
  levelDifference(): number {
    const l = this.levels();
    return l.m - l.c;
  }

  /** The open limb's position that puts the mercury in C at P (the student's "reset to P"). */
  limbForMark(): number {
    const { atmosphere } = this.hidden;
    // with y_C = P: p = gas pressure at P, y_M = P + (p − h_atm), H from the mercury volume
    const p = this.gasPressure(P.pointerMm);
    const yM = P.pointerMm + (p - atmosphere);
    return yM - (this.mercury - P.closedCm2 * P.pointerMm) / P.openCm2;
  }

  /** What this apparatus gives when read perfectly: the line through hθ at the first and last
   * temperatures (gas caught up, mercury at P), γV = G/(h + C). Below the ideal gas's 1/273.15
   * by the bulb's expansion and the dead space at room temperature. */
  apparatusGamma(): number {
    const a = P.targets[0]!;
    const b = P.targets[P.targets.length - 1]!;
    const pa = this.gasPressure(P.pointerMm, a);
    const pb = this.gasPressure(P.pointerMm, b);
    const G = (pb - pa) / (b - a);
    const C = pa - this.hidden.atmosphere - G * a;
    return G / (this.hidden.atmosphere + C);
  }

  /** How far the mercury in C is from P, mm (+ above). */
  offMark(): number {
    return this.levels().c - P.pointerMm;
  }

  thermoRate(): number {
    return this.water.thermoRate();
  }

  step(): void {
    this.water.step(this.dt, this.state.t);
    this.state.t += this.dt;
    // check the capillary once a second of lab time (the levels cost a solve)
    const n = Math.round(this.state.t / this.dt);
    if (n % Math.round(1 / this.dt) === 0 && this.offMark() > P.capillaryAboveMm)
      this.state.log.capillaryS += 1;
  }

  advance(seconds: number): void {
    const n = Math.round(seconds / this.dt);
    for (let i = 0; i < n; i++) this.step();
  }

  /** What is wrong with reading h now. */
  readingTags(): MistakeTag[] {
    const b = this.bath;
    const tags: MistakeTag[] = [];
    if (Math.abs(this.gasTemp - b.thermo) > P.tags.gasLagC) tags.push('gas_lagging');
    if (Math.abs(this.thermoRate()) > P.tags.changingCPerMin) tags.push('temp_changing');
    if (Math.abs(this.offMark()) > P.tags.offMarkMm) tags.push('off_mark');
    return tags;
  }

  /** What went wrong over the whole run. */
  mistakes(): MistakeTag[] {
    const tags: MistakeTag[] = [];
    if (this.bath.log.longestStillHeat > P.tags.stillHeatS) tags.push('poor_stirring');
    if (this.state.log.capillaryS > 0) tags.push('mercury_in_capillary');
    return tags;
  }

  snapshot(): GasSnapshot {
    return {
      hidden: { ...this.hidden },
      state: structuredClone(this.state),
      bath: structuredClone(this.bath),
    };
  }

  restore(s: GasSnapshot): void {
    this.hidden = { ...s.hidden };
    this.amount = this.sealedAmount();
    this.mercury = P.closedCm2 * P.pointerMm;
    this.state = structuredClone(s.state);
    this.water = this.makeBath();
    this.water.state = structuredClone(s.bath);
  }
}
