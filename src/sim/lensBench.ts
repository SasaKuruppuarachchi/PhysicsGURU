/**
 * The optical bench of sheets 22(i) and 22(ii) as geometry: a thin lens in its holder on a
 * metre rule, the object pin, the search pin, and for virtual images a plane mirror and a second
 * pin whose image in the mirror is moved onto the lens's image. Positions are cm along the rule;
 * the object is on the high side of the lens and the eye looks from the low side.
 *
 * Sign convention of the sheets: distances are positive towards the object, so u > 0 always,
 * a real image has v < 0 and the convex lens has f < 0; the concave lens has f > 0 and its
 * (virtual) image v > 0. Then 1/f = 1/v − 1/u, so 1/v = 1/u + 1/f: a graph of 1/v against 1/u
 * has gradient 1 and intercept C = 1/f.
 *
 * Pure TypeScript, deterministic from the seed. Nothing moves by itself, so there is no time step.
 */
import { createRng } from './rng';
import { LENS_PARAMS as P } from './lensParams';
import type { MistakeTag } from './mistakes';

export type LensKind = 'convex' | 'concave';

export interface LensHidden {
  /** focal length in the sheets' convention, cm (convex < 0, concave > 0) */
  f: number;
  /** the lens's optical centre minus the holder's index mark, cm */
  centreOffset: number;
  /** each pin's tip minus its index mark, cm */
  lean: { object: number; search: number; pinB: number };
}

export interface LensState {
  /** index marks on the rule, cm (null: not on the bench) */
  lens: number;
  object: number;
  search: number | null;
  mirror: number | null;
  pinB: number | null;
  /** the eye: sideways off the axis (−1 … 1 of the slider), and how far behind the nearer pin, cm */
  eyeSide: number;
  eyeBack: number;
}

export interface LensImage {
  /** where the image is on the rule, cm (Infinity when the object is at the focus) */
  at: number;
  /** image distance in the sheets' convention, cm */
  v: number;
  /** magnification (negative: inverted) */
  m: number;
  real: boolean;
}

export interface LensSnapshot {
  state: LensState;
}

export interface LensOptions {
  seed: number;
  kind: LensKind;
}

export class LensBench {
  readonly kind: LensKind;
  readonly hidden: LensHidden;
  state: LensState;

  constructor(o: LensOptions) {
    this.kind = o.kind;
    const rng = createRng(o.seed ^ (o.kind === 'convex' ? 0x22a : 0x22b));
    const mag = Math.round(rng.uniform(P.focalCm[0], P.focalCm[1]) * 100) / 100;
    const lean = () => rng.uniform(-P.pinLeanCm, P.pinLeanCm);
    this.hidden = {
      f: o.kind === 'convex' ? -mag : mag,
      centreOffset: rng.uniform(-P.centreOffsetCm, P.centreOffsetCm),
      lean: { object: lean(), search: lean(), pinB: lean() },
    };
    this.state = {
      lens: 50,
      object: 80,
      search: null,
      mirror: null,
      pinB: null,
      eyeSide: 0,
      eyeBack: P.eyeBackCm,
    };
  }

  /** the optical centre of the lens on the rule, cm */
  centre(): number {
    return this.state.lens + this.hidden.centreOffset;
  }

  /** the object distance u (to the object pin's tip), cm */
  u(): number {
    return this.state.object + this.hidden.lean.object - this.centre();
  }

  /** The lens's image of the object pin. */
  image(): LensImage {
    const u = this.u();
    const inv = 1 / u + 1 / this.hidden.f;
    if (Math.abs(inv) < 1e-12) return { at: Infinity, v: Infinity, m: Infinity, real: false };
    const v = 1 / inv;
    return { at: this.centre() + v, v, m: v / u, real: v < 0 };
  }

  /** The search pin's tip, cm (null if it is not on the bench). */
  searchTip(): number | null {
    const s = this.state.search;
    return s === null ? null : s + this.hidden.lean.search;
  }

  /** The plane mirror's image of pin B (mirror on the eye side, B further towards the eye). */
  mirrorImageOfB(): number | null {
    const { mirror, pinB } = this.state;
    if (mirror === null || pinB === null) return null;
    const tip = pinB + this.hidden.lean.pinB;
    return 2 * mirror - tip;
  }

  /** What is matched against the lens's image: the search pin (real image) or B's mirror image. */
  matchPoint(): number | null {
    return this.state.mirror !== null ? this.mirrorImageOfB() : this.searchTip();
  }

  /** The point the eye looks past: the search pin, or pin B with the mirror method. */
  nearestToEye(): number | null {
    return this.state.mirror !== null ? this.state.pinB : this.state.search;
  }

  /** The eye's place on the rule, cm (behind the nearest pin). */
  eyeAt(): number {
    const near = this.nearestToEye() ?? this.state.lens;
    return near - this.state.eyeBack;
  }

  /**
   * How far the image and the matched point appear to move apart as the eye moves from one side
   * to the other, milliradians (0 = no parallax). Positive: the image is beyond the matched point
   * (seen from the eye), so it moves with the eye.
   */
  parallax(): number {
    const img = this.image();
    const m = this.matchPoint();
    if (m === null || !Number.isFinite(img.at)) return Infinity;
    const eye = this.eyeAt();
    const di = img.at - eye;
    const dm = m - eye;
    if (di <= 0 || dm <= 0) return Infinity;
    const swing = 2 * P.eyeSideCm;
    return swing * (1 / dm - 1 / di) * 1000;
  }

  /** The tips are closer than the eye can tell apart along the axis. */
  noParallax(): boolean {
    const m = this.matchPoint();
    const img = this.image();
    return m !== null && Math.abs(m - img.at) <= P.noParallaxCm;
  }

  /** Where the matched pin's index must stand for no parallax, cm (search pin, or pin B). */
  idealMatch(): number | null {
    const img = this.image();
    if (!Number.isFinite(img.at)) return null;
    if (this.state.mirror === null) return img.at - this.hidden.lean.search;
    // 2·mirror − (B + lean) = image
    return 2 * this.state.mirror - img.at - this.hidden.lean.pinB;
  }

  // -- the student's moves ------------------------------------------------------------------

  private clamp(x: number): number {
    return Math.max(0, Math.min(P.ruleCm, Math.round(x * 100) / 100));
  }

  setLens(x: number): void {
    this.state.lens = this.clamp(x);
  }
  setObject(x: number): void {
    this.state.object = this.clamp(x);
  }
  setSearch(x: number | null): void {
    this.state.search = x === null ? null : this.clamp(x);
  }
  setMirror(x: number | null): void {
    this.state.mirror = x === null ? null : this.clamp(x);
  }
  setPinB(x: number | null): void {
    this.state.pinB = x === null ? null : this.clamp(x);
  }
  setEye(side: number, back = this.state.eyeBack): void {
    this.state.eyeSide = Math.max(-1, Math.min(1, side));
    this.state.eyeBack = Math.max(5, back);
  }

  /** The mistakes a coincidence declared now would carry. */
  judge(): MistakeTag[] {
    const tags: MistakeTag[] = [];
    const m = this.matchPoint();
    const img = this.image();
    if (m === null || !Number.isFinite(img.at) || Math.abs(m - img.at) > P.tags.parallaxLeftCm)
      tags.push('parallax_left');
    if (this.state.eyeBack < P.tags.eyeTooCloseCm) tags.push('eye_too_close');
    return tags;
  }

  snapshot(): LensSnapshot {
    return { state: structuredClone(this.state) };
  }

  restore(s: LensSnapshot): void {
    this.state = structuredClone(s.state);
  }
}
