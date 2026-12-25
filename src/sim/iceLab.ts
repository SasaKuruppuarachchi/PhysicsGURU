/**
 * Lumped heat model of the latent-heat-of-fusion experiment (teacher's sheet 28, NIE 2017 no. 27):
 * warm water in a copper calorimeter on wooden supports, small blotted ice pieces added one at a
 * time and pushed under with a wire-gauze stirrer. Explicit Euler on a fixed step DT.
 *
 * Calorimeter + water (θ), with C = m_w·S_w + m_c·S_c·(0.6 + 0.4·wetted share of the wall):
 *   C·dθ/dt = −Σ qᵢ − h·(θ − T_room) − P_evap + P_dew
 * Each ice piece i stays at 0 °C and melts:
 *   qᵢ = k·(mᵢ / 2 g)^(2/3)·f_stir·θ   (from the water),   L·dmᵢ/dt = −(qᵢ + q_airᵢ)
 *   q_airᵢ = h_air·A_exposed·(T_room − 0) while it floats (no stroke for a few seconds)
 * Melt water joins the water at 0 °C (mixing keeps C·θ). Water carried in on an unblotted piece
 * also joins at 0 °C, with no latent heat: the sheet's "wet ice" error.
 * Dew forms on the outer wall below the dew point (P_dew = L_v·dm/dt) and dries above it.
 *
 * Pure TypeScript: no React, no three.js. Rendering only reads `state`.
 */

import { DT, PARAMS } from './params';
import { ICE_PARAMS as P } from './iceParams';
import { createRng, type Rng } from './rng';
import { DENSITY_WATER, S_COPPER_CALORIMETER, S_WATER } from './materials';
import { dewPoint } from './environment';
import type { MistakeTag } from './mistakes';

export interface IceLabConfig {
  seed: number;
  /** calorimeter specific heat capacity, J kg⁻¹ K⁻¹ (default copper 385) */
  calorimeterS?: number;
  /** simulation step, s (tests use a smaller one for the convergence check) */
  dt?: number;
  /** chosen instead of drawn from the seed ("What if?", D94) */
  hidden?: Partial<IceHidden>;
  /** every piece alike: its ice, kg, and the water on it if it is not blotted, share of the ice */
  pieces?: { mass: number; wetShare: number };
}

/** Values hidden from the student, fixed for one attempt. */
export interface IceHidden {
  roomTemp: number;
  humidity: number;
  dewPoint: number;
  calorimeterMass: number;
  calorimeterS: number;
  lossCoefficient: number;
  latentHeat: number;
}

export interface IcePiece {
  /** solid mass left, kg */
  mass: number;
  /** mass when it went in, kg */
  initial: number;
}

/** What happened in the current trial (scoring and mistake tags). */
export interface IceTrialLog {
  piecesAdded: number;
  unblotted: number;
  /** water carried in on the pieces, kg */
  wetMass: number;
  splashedMass: number;
  evaporatedMass: number;
  /** pieces added while the one before was still large */
  tooFast: number;
  floatingSeconds: number;
  longestStirGap: number;
  lidOffSeconds: number;
  dewMax: number;
  firstIceT: number | null;
  /** θ when the first piece went in (the true θ₁) */
  tempAtFirstIce: number | null;
  supportsAtIce: boolean;
  /** lowest θ since the first piece (the true θ₂) */
  minTemp: number | null;
  minT: number | null;
  /** when the last piece in the water had melted (null while ice is in) */
  meltedT: number | null;
  /** energy since the first piece, J */
  energy: { toIce: number; airToIce: number; fromRoom: number; fromDew: number; toEvap: number };
}

export interface IceState {
  t: number;
  /** 0-based trial number */
  trial: number;
  lidOn: boolean;
  supports: boolean;
  /** liquid water in the calorimeter, kg */
  waterMass: number;
  /** θ, °C */
  waterTemp: number;
  /** warm water in the jug for this trial, °C */
  jugTemp: number;
  pieces: IcePiece[];
  /** index of the next piece in this trial's sequence */
  nextPiece: number;
  /** dew on the outer wall, kg */
  dewMass: number;
  lastStirT: number;
  log: IceTrialLog;
}

export interface IceSnapshot {
  state: IceState;
  splashDraws: number;
}

function emptyLog(): IceTrialLog {
  return {
    piecesAdded: 0,
    unblotted: 0,
    wetMass: 0,
    splashedMass: 0,
    evaporatedMass: 0,
    tooFast: 0,
    floatingSeconds: 0,
    longestStirGap: 0,
    lidOffSeconds: 0,
    dewMax: 0,
    firstIceT: null,
    tempAtFirstIce: null,
    supportsAtIce: true,
    minTemp: null,
    minT: null,
    meltedT: null,
    energy: { toIce: 0, airToIce: 0, fromRoom: 0, fromDew: 0, toEvap: 0 },
  };
}

/** Surface area of a cube of ice of mass m, m². */
function cubeArea(m: number): number {
  const side = Math.cbrt(m / P.iceDensity);
  return 6 * side * side;
}

export class IceLab {
  readonly hidden: IceHidden;
  readonly state: IceState;
  readonly dt: number;
  private readonly seed: number;
  private rngSplash: Rng;
  private splashDraws = 0;
  /** this trial's pieces and the water on each if it is not blotted */
  private pieceMasses: number[] = [];
  private wetShares: number[] = [];
  private readonly alike: IceLabConfig['pieces'];

  constructor(cfg: IceLabConfig) {
    this.dt = cfg.dt ?? DT;
    this.seed = cfg.seed;
    const r = createRng(cfg.seed).fork('ice-params');
    const roomTemp = r.uniform(
      P.roomTemp.mean - P.roomTemp.spread,
      P.roomTemp.mean + P.roomTemp.spread,
    );
    const humidity = r.uniform(P.humidity[0], P.humidity[1]);
    this.hidden = {
      roomTemp,
      humidity,
      dewPoint: dewPoint(roomTemp, humidity),
      calorimeterMass: r.uniform(P.calorimeterMass[0], P.calorimeterMass[1]),
      calorimeterS: cfg.calorimeterS ?? S_COPPER_CALORIMETER,
      lossCoefficient: r.uniform(P.lossCoefficient[0], P.lossCoefficient[1]),
      latentHeat: P.latentHeat,
      ...cfg.hidden,
    };
    this.alike = cfg.pieces;
    this.rngSplash = createRng(cfg.seed).fork('ice-splash');
    this.state = {
      t: 0,
      trial: 0,
      lidOn: true,
      supports: true,
      waterMass: 0,
      waterTemp: this.hidden.roomTemp,
      jugTemp: 40,
      pieces: [],
      nextPiece: 0,
      dewMass: 0,
      lastStirT: 0,
      log: emptyLog(),
    };
    this.drawTrial(0);
  }

  /** This trial's jug temperature and pieces (deterministic per seed and trial). */
  private drawTrial(trial: number): void {
    const r = createRng(this.seed).fork(`ice-trial-${trial}`);
    this.state.jugTemp = r.uniform(P.warmWater[0], P.warmWater[1]);
    this.pieceMasses = [];
    this.wetShares = [];
    for (let i = 0; i < P.piecesPerTrial; i++) {
      this.pieceMasses.push(r.uniform(P.pieceMass[0], P.pieceMass[1]));
      this.wetShares.push(r.uniform(P.wetFraction[0], P.wetFraction[1]));
    }
    if (this.alike) {
      this.pieceMasses.fill(this.alike.mass);
      this.wetShares.fill(this.alike.wetShare);
    }
  }

  // ---------- geometry ----------

  get calorimeterArea(): number {
    const d = PARAMS.calorimeterInnerDiameter;
    return (Math.PI * d * d) / 4;
  }

  get iceMass(): number {
    return this.state.pieces.reduce((a, p) => a + p.mass, 0);
  }

  /** Water level above the inner bottom, m (floating ice displaces its own mass of water). */
  waterLevel(): number {
    return (this.state.waterMass + this.iceMass) / DENSITY_WATER / this.calorimeterArea;
  }

  /** Share of the inner height filled, 0..1. */
  fillShare(): number {
    return this.waterLevel() / PARAMS.calorimeterInnerHeight;
  }

  /** Water mass that fills the calorimeter to `share` of its inner height, kg. */
  waterMassForShare(share: number): number {
    return share * PARAMS.calorimeterInnerHeight * this.calorimeterArea * DENSITY_WATER;
  }

  // ---------- what a perfect balance would show, kg ----------

  get massEmptyCalorimeter(): number {
    return this.hidden.calorimeterMass;
  }
  /** calorimeter + water + ice + dew on the wall */
  get massTotal(): number {
    return this.hidden.calorimeterMass + this.state.waterMass + this.iceMass + this.state.dewMass;
  }

  /** Heat capacity of calorimeter + water, J/K (only the wetted part of the wall follows θ). */
  get heatCapacity(): number {
    const wetted = Math.min(1, this.fillShare());
    return (
      this.state.waterMass * S_WATER +
      this.hidden.calorimeterMass * this.hidden.calorimeterS * (0.6 + 0.4 * wetted)
    );
  }

  /** Mass of the next piece the student will pick up, kg. */
  get nextPieceMass(): number {
    return this.pieceMasses[this.state.nextPiece % this.pieceMasses.length]!;
  }

  /** The piece added last still has more than `share` of its mass. */
  lastPieceLeft(share: number = P.tooFastShare): boolean {
    const p = this.state.pieces[this.state.pieces.length - 1];
    return !!p && p.mass > share * p.initial;
  }

  // ---------- actions ----------

  setLid(on: boolean): void {
    this.state.lidOn = on;
  }
  setSupports(on: boolean): void {
    this.state.supports = on;
  }

  /** Pour warm water from the jug, kg. */
  pourWater(mass: number): void {
    // at the brim the rest runs over the side: the can holds no more than it holds
    mass = Math.min(mass, this.waterMassForShare(1) - this.state.waterMass - this.iceMass);
    if (mass <= 0) return;
    const s = this.state;
    const total = s.waterMass + mass;
    s.waterTemp =
      s.waterMass > 0 ? (s.waterTemp * s.waterMass + s.jugTemp * mass) / total : s.jugTemp;
    s.waterMass = total;
  }

  removeWater(mass: number): void {
    this.state.waterMass = Math.max(0, this.state.waterMass - mass);
  }

  /** A stroke of the wire-gauze stirrer (pushes the pieces under, mixes). */
  stir(): void {
    this.state.lastStirT = this.state.t;
  }

  /** Water at 0 °C joins (what is on a piece, no latent heat), kg. */
  addColdWater(mass: number): void {
    const s = this.state;
    const C = this.heatCapacity;
    s.waterTemp = (s.waterTemp * C) / (C + mass * S_WATER);
    s.waterMass += mass;
  }

  /**
   * One piece from the bowl into the water. `blotted`: dried on the filter paper first.
   * `releaseHeight`: how far above the water it was let go, m (the sheet: bring it close to the
   * surface and slip it in).
   */
  addPiece(opts: { blotted: boolean; releaseHeight: number }): { mass: number; splashed: boolean } {
    const s = this.state;
    const log = s.log;
    const i = s.nextPiece % this.pieceMasses.length;
    const m = this.pieceMasses[i]!;
    const wet = m * (opts.blotted ? P.blottedFraction : this.wetShares[i]!);
    if (log.firstIceT === null) {
      log.firstIceT = s.t;
      log.tempAtFirstIce = s.waterTemp;
      log.supportsAtIce = s.supports;
      log.minTemp = s.waterTemp;
      log.minT = s.t;
    }
    if (this.lastPieceLeft()) log.tooFast++;
    this.addColdWater(wet);
    log.wetMass += wet;
    if (!opts.blotted) log.unblotted++;
    s.pieces.push({ mass: m, initial: m });
    log.meltedT = null;
    s.nextPiece++;
    log.piecesAdded++;

    let splashed = false;
    if (opts.releaseHeight > P.splashAboveM) {
      const k = Math.min(
        1,
        (opts.releaseHeight - P.splashAboveM) / (P.splashFullM - P.splashAboveM),
      );
      this.splashDraws++;
      if (this.rngSplash.chance(P.splashMaxProbability * k)) {
        this.splashDraws++;
        const lost = Math.min(
          s.waterMass,
          this.rngSplash.uniform(P.splashMass[0], P.splashMass[1]),
        );
        s.waterMass -= lost;
        log.splashedMass += lost;
        splashed = true;
      }
    }
    return { mass: m, splashed };
  }

  /**
   * Start the next trial: the calorimeter is emptied, dried (dew wiped off) and back at room
   * temperature; the jug is refilled with warm water and a new bowl of pieces is used.
   */
  newTrial(): void {
    const s = this.state;
    s.trial++;
    s.waterMass = 0;
    s.waterTemp = this.hidden.roomTemp;
    s.pieces = [];
    s.nextPiece = 0;
    s.dewMass = 0;
    s.log = emptyLog();
    this.drawTrial(s.trial);
  }

  /** Advance by `seconds` of simulated time in fixed steps. */
  advance(seconds: number): void {
    const n = Math.round(seconds / this.dt);
    for (let i = 0; i < n; i++) this.step();
  }

  /** One fixed step. */
  step(): void {
    const s = this.state;
    const h = this.hidden;
    const log = s.log;
    const dt = this.dt;
    if (!s.lidOn) log.lidOffSeconds += dt;

    if (s.waterMass > 0) {
      const C0 = this.heatCapacity;
      const room = h.roomTemp;
      const evapCoef = s.lidOn ? P.evapLidOn : P.evapLidOff;
      const pEvap = Math.max(0, evapCoef * (s.waterTemp - room + P.evapOffset));
      const pLoss =
        h.lossCoefficient * (s.supports ? 1 : P.noSupportsFactor) * (s.waterTemp - room);

      // dew on the outer wall: forms below the dew point, dries above it
      let pDew = 0;
      if (s.waterTemp < h.dewPoint) {
        const rate = P.dewRate * (h.dewPoint - s.waterTemp);
        s.dewMass += rate * dt;
        pDew = rate * P.condensationHeat;
      } else if (s.dewMass > 0) {
        const rate = Math.min(s.dewMass / dt, P.dewRate * (s.waterTemp - h.dewPoint));
        s.dewMass -= rate * dt;
        pDew = -rate * P.condensationHeat;
      }
      log.dewMax = Math.max(log.dewMax, s.dewMass);

      // ice
      let qIce = 0;
      let melted = 0;
      if (s.pieces.length > 0) {
        const sinceStir = s.t - s.lastStirT;
        const stirred = Math.exp(-sinceStir / P.stirDecayTau);
        const f = 1 / P.stillMeltFactor + (1 - 1 / P.stillMeltFactor) * stirred;
        const floating = sinceStir > P.floatAfterS;
        if (floating) log.floatingSeconds += dt;
        const since = Math.max(s.lastStirT, log.firstIceT ?? s.t);
        log.longestStirGap = Math.max(log.longestStirGap, s.t - since);
        for (const p of s.pieces) {
          const q = P.meltCoefRef * Math.pow(p.mass / 0.002, 2 / 3) * f * Math.max(0, s.waterTemp);
          const air = floating
            ? P.airCoefficient * P.floatingExposed * cubeArea(p.mass) * Math.max(0, room)
            : 0;
          let qw = q * dt;
          let qa = air * dt;
          let dm = (qw + qa) / h.latentHeat;
          if (dm > p.mass) {
            const k = p.mass / dm;
            qw *= k;
            qa *= k;
            dm = p.mass;
          }
          p.mass -= dm;
          melted += dm;
          qIce += qw;
          log.energy.airToIce += qa;
        }
        s.pieces = s.pieces.filter((p) => p.mass > 1e-9);
        if (s.pieces.length === 0) log.meltedT = s.t + dt;
      }

      s.waterTemp += ((-pLoss - pEvap + pDew) * dt - qIce) / C0;
      // the melt water joins at 0 °C
      if (melted > 0) {
        s.waterTemp = (s.waterTemp * C0) / (C0 + melted * S_WATER);
        s.waterMass += melted;
      }
      const evap = (pEvap / P.condensationHeat) * dt;
      s.waterMass = Math.max(0, s.waterMass - evap);
      log.evaporatedMass += evap;

      if (log.firstIceT !== null) {
        log.energy.toIce += qIce;
        log.energy.fromRoom -= pLoss * dt;
        log.energy.fromDew += pDew * dt;
        log.energy.toEvap += pEvap * dt;
        if (log.minTemp === null || s.waterTemp < log.minTemp) {
          log.minTemp = s.waterTemp;
          log.minT = s.t + dt;
        }
      }
    }
    s.t += dt;
  }

  /** Mistakes visible from this trial's apparatus state (the game adds reading mistakes). */
  mistakes(): MistakeTag[] {
    const log = this.state.log;
    const tags: MistakeTag[] = [];
    if (log.firstIceT === null) return tags;
    if (!log.supportsAtIce) tags.push('missing_supports');
    if (log.unblotted > 0) tags.push('wet_ice');
    if (log.splashedMass > 0) tags.push('splash');
    if (log.floatingSeconds > P.floatingTagS) tags.push('floating_ice');
    if (log.tooFast > 0) tags.push('ice_too_fast');
    if (log.longestStirGap > P.poorStirringGap) tags.push('poor_stirring');
    if (log.lidOffSeconds > P.lidOffTagS) tags.push('lid_off');
    if (log.tempAtFirstIce !== null && log.minTemp !== null) {
      const room = this.hidden.roomTemp;
      const above = log.tempAtFirstIce - room;
      const below = room - log.minTemp;
      if (Math.abs(above - below) > P.unbalancedTagC) tags.push('unbalanced_range');
    }
    return tags;
  }

  /** Dew on the wall now would add to m₃. */
  get wallWet(): boolean {
    return this.state.dewMass > P.dewTagMass;
  }

  snapshot(): IceSnapshot {
    return { state: structuredClone(this.state), splashDraws: this.splashDraws };
  }

  restore(snap: IceSnapshot): void {
    const trial = this.state.trial;
    Object.assign(this.state, structuredClone(snap.state));
    if (this.state.trial !== trial) this.drawTrial(this.state.trial);
    this.rngSplash = createRng(this.seed).fork('ice-splash');
    for (let i = 0; i < snap.splashDraws; i++) this.rngSplash.next();
    this.splashDraws = snap.splashDraws;
  }
}
