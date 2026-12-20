/**
 * The spectrometer of sheets 21(i) and 21(ii), seen from above. A sodium lamp lights the slit of
 * a fixed collimator, whose light travels along 0°. The telescope turns about the centre: at
 * angle φ it takes in light travelling along φ (φ = 0: in line with the collimator, the direct
 * image). The prism table turns too (ψ) and carries the prism, the three levelling screws D, E, F
 * and the two verniers V₁ and V₂ (180° apart). The main circular scale turns with the telescope,
 * so a vernier reads R = C − φ + ψ (the numbers grow clockwise), and V₂ = V₁ + 180°. The vernier
 * disc is a little off the scale's centre, so V₁ and V₂ are each off by ±e·sin(…): their mean
 * is not (the reason for two verniers).
 *
 * Images of the slit: the direct one (no prism), reflections from the prism's lit faces, and the
 * ray refracted through faces AB and AC. Each has a direction (where the telescope must point)
 * and an elevation above the horizontal cross-wire, set by how far the face leans: the table's
 * slope from its screws plus the face's own lean off square. The table is "level" when both
 * faces are square to the telescope's turning plane (sheet 21(ii), notes).
 *
 * Focus: the eyepiece is right when the cross-wires look sharp; the objective is right for
 * parallel light when a distant object is sharp; the slit image is sharp when the collimator's
 * light has the vergence the telescope is set for, so a telescope set wrong can be matched by a
 * collimator set wrong too (not parallel light: the refracted image then shifts a little).
 *
 * Pure TypeScript, deterministic from the seed. Nothing moves by itself: there is no time step.
 */
import { createRng } from './rng';
import { SPECTRO_PARAMS as P } from './spectroParams';
import { wrap180, wrap360 } from './spectroCalc';

const RAD = Math.PI / 180;
/** the telescope stops this far either side of the collimator, degrees */
export const BLOCK_DEG = 28;

export type ScrewId = 'D' | 'E' | 'F';
export const SCREWS: readonly ScrewId[] = ['D', 'E', 'F'];
/** where the screws stand on the table, degrees in the table's frame: with the apex to the
 * collimator (21(i)) F stands behind face AB and D behind face AC, so F moves the image at P
 * most and D the image at Q, and E (opposite the apex) moves both a little (the sheet's order) */
export const SCREW_AT: Record<ScrewId, number> = { D: 240, E: 0, F: 120 };

/** How the prism stands on the table: apex to the collimator (21(i)) or for refraction (21(ii)). */
export type PrismPlace = 'apex' | 'refract';
export type FaceId = 'AB' | 'AC';
export type ImageKind = 'direct' | 'reflectAB' | 'reflectAC' | 'refracted';

export interface SpectroHidden {
  /** prism angle, degrees */
  A: number;
  /** refractive index for the sodium D line */
  n: number;
  /** V₁ reads this when φ = ψ = 0 (eccentricity aside), degrees */
  scaleOffset: number;
  /** eccentricity of the vernier disc: amplitude, degrees, and phase, degrees */
  ecc: number;
  eccPhase: number;
  /** the right eyepiece draw, objective and collimator settings, mm */
  eyeStar: number;
  telStar: number;
  colStar: number;
  /** each face's normal leans this far above the table's plane, degrees */
  faceLean: Record<FaceId, number>;
  /** 21(ii): the angle of incidence on face AB as the prism is first placed, degrees */
  placeI: number;
}

export interface SpectroState {
  lampOn: boolean;
  lampAtSlit: boolean;
  /** eyepiece draw, objective and collimator focus, mm */
  eyepiece: number;
  objective: number;
  collimator: number;
  /** slit width, mm */
  slit: number;
  /** telescope direction φ and prism table ψ, degrees in [0, 360) */
  telescope: number;
  telClamped: boolean;
  table: number;
  tableClamped: boolean;
  /** screw heights, mm (0 = mid travel) */
  screws: Record<ScrewId, number>;
  /** the prism on the table: how it was placed, its apex direction in the table's frame
   * (degrees), and whether it lies flipped (B and C swapped) */
  prism: null | { place: PrismPlace; rot: number; flip: boolean };
}

export interface SlitImage {
  kind: ImageKind;
  /** the direction the light travels, so where the telescope must point, degrees in [0, 360) */
  at: number;
  /** above the horizontal cross-wire, degrees */
  elev: number;
  /** the angle of incidence on the face it came from (reflection and refraction), degrees */
  incidence?: number;
}

/** What the telescope shows: an image's place in the field, degrees from the cross-wires. */
export interface SeenImage extends SlitImage {
  /** to the right of the vertical cross-wire, degrees (the telescope turned clockwise brings
   * the image to the left: as a camera pans) */
  x: number;
  y: number;
}

export interface SpectroSnapshot {
  state: SpectroState;
}

export interface SpectroOptions {
  seed: number;
  /** the sheet: 21(i) (prism angle, V₁ passes 360° in about half the attempts) or 21(ii) */
  sheet: 'i' | 'ii';
}

/** unit vector of a direction, degrees */
const dir = (deg: number): [number, number] => [Math.cos(deg * RAD), Math.sin(deg * RAD)];
const ang = (v: [number, number]) => wrap360(Math.atan2(v[1], v[0]) / RAD);
const dot = (a: [number, number], b: [number, number]) => a[0] * b[0] + a[1] * b[1];

/** Refraction of unit direction d at a surface with unit normal n towards the incoming side. */
function refract(d: [number, number], n: [number, number], eta: number): [number, number] | null {
  const cosi = -dot(n, d);
  const k = 1 - eta * eta * (1 - cosi * cosi);
  if (k < 0) return null;
  const f = eta * cosi - Math.sqrt(k);
  return [eta * d[0] + f * n[0], eta * d[1] + f * n[1]];
}

export class Spectrometer {
  readonly sheet: 'i' | 'ii';
  readonly hidden: SpectroHidden;
  state: SpectroState;
  /** the screw heights that level the table for the prism as placed (null: no prism) */
  private levelCache: { key: string; h: Record<ScrewId, number> } | null = null;

  constructor(o: SpectroOptions) {
    this.sheet = o.sheet;
    const rng = createRng(o.seed ^ (o.sheet === 'i' ? 0x21a : 0x21b));
    const A = round4(rng.uniform(P.prismAngleDeg[0], P.prismAngleDeg[1]));
    const n = round4(rng.uniform(P.nSodium[0], P.nSodium[1]));
    const lean = () => rng.uniform(-P.faceSquareMin, P.faceSquareMin) / 60;
    this.hidden = {
      A,
      n,
      scaleOffset: 0,
      ecc: rng.uniform(P.eccentricityMin[0], P.eccentricityMin[1]) / 60,
      eccPhase: rng.uniform(0, 360),
      eyeStar: round2(rng.uniform(P.eyepieceStarMm[0], P.eyepieceStarMm[1])),
      telStar: round2(rng.uniform(P.focusStarMm[0], P.focusStarMm[1])),
      colStar: round2(rng.uniform(P.focusStarMm[0], P.focusStarMm[1])),
      faceLean: { AB: lean(), AC: lean() },
      placeI: 66,
    };
    // the scale's offset: 21(i) makes V₁ pass 360° between P and Q in about half the attempts
    if (o.sheet === 'i') {
      const crossing = rng.chance(P.crossingChance);
      const span = 2 * A;
      const readP = crossing ? rng.uniform(360 - span + 3, 357) : rng.uniform(4, 360 - span - 4);
      // P (reflection from AB) is at φ = 180 + 2·(normal of AB) with the apex at 180°
      const phiP = this.apexReflection('AB');
      this.hidden.scaleOffset = wrap360(readP + phiP);
    } else {
      this.hidden.scaleOffset = rng.uniform(0, 360);
    }
    const startOff = () => rng.uniform(-P.screwStartMm, P.screwStartMm);
    const s = rng.fork('start');
    this.state = {
      lampOn: false,
      lampAtSlit: false,
      eyepiece: round2(farFrom(s, this.hidden.eyeStar, P.eyepieceMm, 1.5)),
      objective: round2(farFrom(s, this.hidden.telStar, P.focusMm, 3)),
      collimator: round2(farFrom(s, this.hidden.colStar, P.focusMm, 3)),
      slit: 0.5,
      telescope: wrap360(round2(s.uniform(25, 45) * (s.chance(0.5) ? 1 : -1))),
      telClamped: false,
      table: 0,
      tableClamped: true,
      screws: { D: startOff(), E: startOff(), F: startOff() },
      prism: null,
    };
    if (o.sheet === 'ii') {
      // 21(ii) starts with the table levelled as in 21(i)
      this.hidden.placeI = round2(rng.uniform(P.placeIncidenceDeg[0], P.placeIncidenceDeg[1]));
      this.placePrism('refract');
      this.state.screws = { ...this.levelScrews() };
      this.state.prism = null;
      this.state.table = 0;
    }
  }

  // ---- geometry ------------------------------------------------------------------------------

  /** The apex direction of the prism in the lab, degrees (null: no prism). */
  apexDir(s = this.state): number | null {
    return s.prism ? wrap360(s.prism.rot + s.table) : null;
  }

  /** A face's outward normal in the lab, degrees. */
  faceNormal(face: FaceId, s = this.state): number | null {
    const t = this.apexDir(s);
    if (t === null || !s.prism) return null;
    const side = (face === 'AB' ? -1 : 1) * (s.prism.flip ? -1 : 1);
    return wrap360(t + side * (90 - this.hidden.A / 2));
  }

  /** With the apex at 180° (21(i)), where a face's reflection goes, degrees. */
  private apexReflection(face: FaceId): number {
    const side = face === 'AB' ? -1 : 1;
    return wrap360(2 * (180 + side * (90 - this.hidden.A / 2)) + 180);
  }

  /** The slope of the table's top from its screws (mm per mm, in the table's frame). */
  slope(screws = this.state.screws): [number, number] {
    // plane z = gx·x + gy·y + c through the three screw tops
    const pt = (k: ScrewId): [number, number, number] => {
      const [x, y] = dir(SCREW_AT[k]);
      return [x * P.screwRadiusMm, y * P.screwRadiusMm, screws[k]];
    };
    const a = pt('D');
    const b = pt('E');
    const c = pt('F');
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as const;
    // normal = u × v; slope = −(nx/nz, ny/nz)
    const nx = u[1] * v[2] - u[2] * v[1];
    const ny = u[2] * v[0] - u[0] * v[2];
    const nz = u[0] * v[1] - u[1] * v[0];
    return [-nx / nz, -ny / nz];
  }

  /** How far a face's normal points above the horizontal, degrees. */
  faceTilt(face: FaceId, s = this.state): number | null {
    const nLab = this.faceNormal(face, s);
    if (nLab === null) return null;
    const g = this.slope(s.screws);
    const nTable = dir(nLab - s.table);
    return Math.atan(dot(g, nTable)) / RAD + this.hidden.faceLean[face];
  }

  /** The screw heights that make both faces square to the telescope's plane (E kept). */
  levelScrews(s = this.state): Record<ScrewId, number> {
    if (!s.prism) return { ...s.screws };
    const key = `${s.prism.rot}|${s.prism.flip}|${s.screws.E}`;
    if (this.levelCache?.key === key) return this.levelCache.h;
    const nAB = dir(this.faceNormal('AB', s)! - s.table);
    const nAC = dir(this.faceNormal('AC', s)! - s.table);
    const tAB = Math.tan(-this.hidden.faceLean.AB * RAD);
    const tAC = Math.tan(-this.hidden.faceLean.AC * RAD);
    // solve g·nAB = tAB, g·nAC = tAC
    const det = nAB[0] * nAC[1] - nAB[1] * nAC[0];
    const g: [number, number] = [
      (tAB * nAC[1] - nAB[1] * tAC) / det,
      (nAB[0] * tAC - tAB * nAC[0]) / det,
    ];
    const h = {} as Record<ScrewId, number>;
    const e = dir(SCREW_AT.E);
    const base = s.screws.E - P.screwRadiusMm * dot(g, e);
    for (const k of SCREWS) h[k] = base + P.screwRadiusMm * dot(g, dir(SCREW_AT[k]));
    this.levelCache = { key, h };
    return h;
  }

  // ---- images ---------------------------------------------------------------------------------

  /** Light reaches the slit (lamp on, at the slit, the jaws open). */
  lit(s = this.state): boolean {
    return s.lampOn && s.lampAtSlit && s.slit >= P.slitMm[0];
  }

  /** Every image of the slit, wherever the telescope points. */
  images(s = this.state): SlitImage[] {
    if (!this.lit(s)) return [];
    if (!s.prism) return [{ kind: 'direct', at: 0, elev: 0 }];
    const out: SlitImage[] = [];
    const d = dir(0);
    for (const face of ['AB', 'AC'] as const) {
      const nAng = this.faceNormal(face, s)!;
      const n = dir(nAng);
      const cosi = -dot(d, n);
      if (cosi <= 0.02) continue; // the face does not look at the collimator
      const at = wrap360(2 * nAng + 180);
      const i = Math.acos(Math.min(1, cosi)) / RAD;
      const tilt = this.faceTilt(face, s)!;
      out.push({
        kind: face === 'AB' ? 'reflectAB' : 'reflectAC',
        at,
        elev: 2 * tilt * cosi,
        incidence: i,
      });
    }
    const r = this.refracted(s);
    if (r) out.push(r);
    return out;
  }

  /** The ray through faces AB and AC (21(ii)), with the collimator's non-parallel shift. */
  refracted(s = this.state): SlitImage | null {
    if (!s.prism || s.prism.place !== 'refract' || !this.lit(s)) return null;
    const nIn = dir(this.faceNormal('AB', s)!);
    const nOut = dir(this.faceNormal('AC', s)!);
    const d = dir(0);
    const cosi = -dot(d, nIn);
    if (cosi <= 0.02) return null;
    const t = refract(d, nIn, 1 / this.hidden.n);
    if (!t) return null;
    if (dot(t, nOut) <= 0) return null;
    const e = refract(t, [-nOut[0], -nOut[1]], this.hidden.n);
    if (!e) return null;
    const shift = ((s.collimator - this.hidden.colStar) * P.nonParallelShiftMinPerMm) / 60;
    const i = Math.acos(Math.min(1, cosi)) / RAD;
    return { kind: 'refracted', at: wrap360(ang(e) + shift), elev: 0, incidence: i };
  }

  /** The angle of incidence on face AB (refraction placement), degrees, or null. */
  incidence(s = this.state): number | null {
    if (!s.prism) return null;
    const n = dir(this.faceNormal('AB', s)!);
    const cosi = -dot(dir(0), n);
    return cosi > 0 ? Math.acos(Math.min(1, cosi)) / RAD : null;
  }

  /** The deviation of the refracted image now (0 → its direction, clockwise), degrees. */
  deviation(s = this.state): number | null {
    const r = this.refracted(s);
    return r ? wrap360(-r.at) : null;
  }

  /** The images in the telescope's field now. */
  seen(s = this.state): SeenImage[] {
    const out: SeenImage[] = [];
    for (const im of this.images(s)) {
      const off = wrap180(im.at - s.telescope);
      if (Math.abs(off) > P.fieldDeg + 0.5 || Math.abs(im.elev) > P.fieldDeg + P.slitHalfHeightDeg)
        continue;
      out.push({ ...im, x: -off, y: im.elev });
    }
    return out;
  }

  // ---- focus ----------------------------------------------------------------------------------

  /** How far the cross-wires are out of focus, mm of eyepiece draw (0: sharp). */
  crosswireBlur(s = this.state): number {
    return Math.abs(s.eyepiece - this.hidden.eyeStar);
  }

  /** How far a distant object is out of focus in the telescope, mm (eyepiece aside). */
  distantBlur(s = this.state): number {
    return Math.abs(s.objective - this.hidden.telStar);
  }

  /** How far the slit's image is out of focus in the telescope, mm (eyepiece aside). */
  slitBlur(s = this.state): number {
    return Math.abs(s.objective - this.hidden.telStar - (s.collimator - this.hidden.colStar));
  }

  eyepieceOk(s = this.state): boolean {
    return this.crosswireBlur(s) <= P.eyepieceTolMm;
  }

  telescopeOk(s = this.state): boolean {
    return this.distantBlur(s) <= P.focusTolMm;
  }

  /** The collimator gives parallel light (its own setting right, whatever the telescope). */
  collimatorOk(s = this.state): boolean {
    return Math.abs(s.collimator - this.hidden.colStar) <= P.focusTolMm;
  }

  slitOk(s = this.state): boolean {
    return s.slit >= P.slitGoodMm[0] && s.slit <= P.slitGoodMm[1];
  }

  /** Both faces' reflections are symmetric about the horizontal cross-wire. */
  levelled(s = this.state): boolean {
    if (!s.prism) return false;
    return (['AB', 'AC'] as const).every((f) => {
      const t = this.faceTilt(f, s);
      return t !== null && Math.abs(t * 60) <= P.levelTolMin;
    });
  }

  // ---- the scales -----------------------------------------------------------------------------

  /** What vernier 1 or 2 reads now, degrees in [0, 360). */
  reading(v: 1 | 2, s = this.state): number {
    const h = this.hidden;
    const rel = s.telescope - s.table;
    const ecc = h.ecc * Math.sin((rel - h.eccPhase) * RAD);
    const r = h.scaleOffset - s.telescope + s.table;
    return wrap360(v === 1 ? r + ecc : r + 180 - ecc);
  }

  /** The cross-wire's offset from an image, arc-minutes (positive: the image to the right). */
  crosswireOffMin(kind: ImageKind, s = this.state): number | null {
    const im = this.images(s).find((i) => i.kind === kind);
    if (!im) return null;
    return -wrap180(im.at - s.telescope) * 60;
  }

  // ---- actions --------------------------------------------------------------------------------

  setLamp(on: boolean): void {
    this.state.lampOn = on;
  }

  setLampAtSlit(at: boolean): void {
    this.state.lampAtSlit = at;
  }

  setEyepiece(mm: number): void {
    this.state.eyepiece = clamp(mm, P.eyepieceMm);
  }

  setObjective(mm: number): void {
    this.state.objective = clamp(mm, P.focusMm);
  }

  setCollimator(mm: number): void {
    this.state.collimator = clamp(mm, P.focusMm);
  }

  setSlit(mm: number): void {
    this.state.slit = clamp(mm, P.slitMm);
  }

  /** Turn the telescope (coarse when free, fine by the tangent screw when clamped), degrees.
   * It stops against the collimator (it cannot pass through it). */
  turnTelescope(deg: number): void {
    let to: number;
    const lo = 180 - BLOCK_DEG;
    const hi = 180 + BLOCK_DEG;
    // unwrap so the turn is a straight path from `from`
    const f = wrap360(this.state.telescope);
    const t = f + deg;
    if (f <= lo && t > lo) to = lo;
    else if (f >= hi && t < hi) to = hi;
    else if (t > 360 + lo) to = 360 + lo;
    else if (t < hi - 360) to = hi - 360;
    else to = t;
    this.state.telescope = wrap360(to);
  }

  setTelescope(deg: number): void {
    this.state.telescope = wrap360(deg);
  }

  clampTelescope(on: boolean): void {
    this.state.telClamped = on;
  }

  turnTable(deg: number): void {
    this.state.table = wrap360(this.state.table + deg);
  }

  clampTable(on: boolean): void {
    this.state.tableClamped = on;
  }

  setScrew(k: ScrewId, mm: number): void {
    this.state.screws = {
      ...this.state.screws,
      [k]: clamp(mm, [-P.screwTravelMm, P.screwTravelMm]),
    };
  }

  /**
   * Put the prism on the table: apex to the collimator near the centre (21(i)), or with light
   * falling on face AB at `incidence` degrees and leaving by AC, deviated clockwise (21(ii)).
   */
  placePrism(place: PrismPlace, incidence = this.hidden.placeI): void {
    const A = this.hidden.A;
    if (place === 'apex') {
      this.state.prism = { place, rot: wrap360(180 - this.state.table), flip: false };
    } else {
      // flipped (B and C swapped) so the image deviates clockwise: AB's normal at 180° − i.
      // The prism always stands the same way on the table (so the levelling holds); the table
      // is turned to give the incidence.
      const rot = wrap360(90 - 66 + A / 2);
      const apex = 90 - incidence + A / 2;
      this.state.prism = { place, rot, flip: true };
      this.state.table = wrap360(apex - rot);
    }
    this.levelCache = null;
  }

  removePrism(): void {
    this.state.prism = null;
  }

  snapshot(): SpectroSnapshot {
    return { state: structuredClone(this.state) };
  }

  restore(s: SpectroSnapshot): void {
    this.state = structuredClone(s.state);
    this.levelCache = null;
  }
}

function round2(x: number): number {
  return Math.round(x * 100) / 100;
}
function round4(x: number): number {
  return Math.round(x * 10000) / 10000;
}
function clamp(x: number, [lo, hi]: readonly [number, number]): number {
  return Math.min(hi, Math.max(lo, x));
}
/** A start value inside the range at least `gap` from the right one. */
function farFrom(
  rng: ReturnType<typeof createRng>,
  star: number,
  range: readonly [number, number],
  gap: number,
): number {
  const lo = range[0] + 0.5;
  const hi = range[1] - 0.5;
  const below = star - gap - lo;
  const above = hi - (star + gap);
  if (below <= 0 && above <= 0) return star + gap;
  const pick = rng.uniform(0, Math.max(0, below) + Math.max(0, above));
  return pick < Math.max(0, below) ? lo + pick : star + gap + (pick - Math.max(0, below));
}
