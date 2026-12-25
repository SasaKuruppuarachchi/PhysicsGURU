/**
 * "What if?" tests for Experiment 34 (D94): the coil in the water bath twice, with one thing
 * changed. The numbers a student sees come from these runs; the 3D scene plays the changed lab.
 * Pure TypeScript.
 */
import { AlphaLab, coilR } from './alphaLab';
import { computeAlpha, type AlphaColumn } from './alphaCalc';
import { verdictOf } from './verdict';

export interface Setup {
  /** the coil at room temperature, Ω, and its α, per °C */
  roomR: number;
  alpha: number;
  /** the box in the right gap, Ω */
  box: number;
  /** resistance of the two leads to the coil; they stay at room temperature, Ω */
  leads: number;
  stirred: boolean;
  /** the last reading is taken as the water cools to its temperature, not as it warms */
  falling: boolean;
}

export const ROOM = 27.5;
const COPPER = 0.0043;

export const NORMAL: Setup = {
  roomR: 100,
  alpha: COPPER,
  box: 110,
  leads: 0,
  stirred: true,
  falling: false,
};

/** One thing changed in each. */
export const CHANGES = {
  long: { ...NORMAL, roomR: 2 * NORMAL.roomR },
  constantan: { ...NORMAL, alpha: 0.00003 },
  box: { ...NORMAL, box: 160 },
  leads: { ...NORMAL, leads: 10 },
  falling: { ...NORMAL, falling: true },
  still: { ...NORMAL, stirred: false },
} satisfies Record<string, Setup>;
export type ChangeId = keyof typeof CHANGES;
export const CHANGE_IDS = Object.keys(CHANGES) as ChangeId[];

/** the readings after the first one at room temperature, °C */
export const TARGETS = [40, 50, 60, 70] as const;
export const LAST = TARGETS[TARGETS.length - 1]!;
/** the bath is held at each temperature this long before the reading, s */
export const HOLD_S = 45;
/** how far above the last temperature the bath goes before a falling reading, °C */
const OVER = 4;

/** The bench before the first reading: everything at room temperature, the bridge wired. */
export function readyLab(s: Setup): AlphaLab {
  const lab = new AlphaLab({ seed: 34 });
  const R0 = s.roomR / (1 + s.alpha * ROOM);
  // `restore` also gives the bath this room; the cell and the bridge wire are the same in every test
  const snap = lab.snapshot();
  const rho = 0.02;
  const hidden = { ...snap.hidden, rhoPerCm: rho, endA: 0.6 * rho, endB: 0.6 * rho };
  Object.assign(hidden, { endACm: 0.6, endBCm: 0.6, E0: 1.5, r: 0.9 });
  Object.assign(snap.bath, { water: ROOM, body: ROOM, thermo: ROOM });
  lab.restore({
    ...snap,
    hidden,
    state: { ...snap.state, E: hidden.E0 },
    coil: { R0, alpha: s.alpha, room: ROOM, leads: s.leads },
  } as typeof snap);
  lab.setUnknown(coilR(lab.coil, ROOM) + s.leads);
  lab.setBoxTo(s.box);
  return lab;
}

/** The balance length now, as read on the millimetre scale, cm. */
export const readL = (lab: AlphaLab) => Math.round(lab.balancePoint()! * 10) / 10;

/** One reading: the thermometer and the balance length. */
export interface Point {
  theta: number;
  l: number;
}

/**
 * The practical as a list of small steps: `tick` moves the lab on by one step of its own time and
 * says when all readings are taken. The scene and `runSetup` use the same one.
 */
export class Heating {
  readonly points: Point[] = [];
  private i = 0;
  private phase: 'up' | 'down' | 'hold' = 'up';
  private holdUntil = 0;

  constructor(
    readonly lab: AlphaLab,
    private readonly s: Setup,
  ) {
    this.read();
    lab.setFlame('high');
  }

  private read(): void {
    this.points.push({ theta: this.lab.bath.thermo, l: readL(this.lab) });
  }

  private hold(): void {
    this.lab.setFlame('hold');
    this.phase = 'hold';
    this.holdUntil = this.lab.state.t + HOLD_S;
  }

  /** one step of the lab; true when the last reading has been taken */
  tick(): boolean {
    const { lab, s } = this;
    const target = TARGETS[this.i];
    if (target === undefined) return true;
    if (s.stirred && lab.bath.stirUntil - lab.state.t < 1) lab.stir();
    lab.step();
    const { thermo } = lab.bath;
    const falling = s.falling && target === LAST;
    if (this.phase === 'up' && thermo >= target + (falling ? OVER : 0)) {
      if (falling) {
        lab.setFlame('off');
        this.phase = 'down';
      } else this.hold();
    } else if (this.phase === 'down' && thermo <= target) this.hold();
    else if (this.phase === 'hold' && lab.state.t >= this.holdUntil) {
      this.read();
      this.i++;
      this.phase = 'up';
      if (TARGETS[this.i] !== undefined) lab.setFlame('high');
    }
    return TARGETS[this.i] === undefined;
  }
}

export interface Outcome {
  points: Point[];
  /** the last balance length, cm */
  l: number;
  /** what the student works out from the graph of these readings, in 10⁻³ per °C */
  alpha: number;
  /** how long it took, s of lab time */
  time: number;
}

export function runSetup(s: Setup): Outcome {
  const run = new Heating(readyLab(s), s);
  while (!run.tick());
  const { points, lab } = run;
  // the thermometer is read to half of its 0.5 °C division
  const cols: AlphaColumn[] = points.map((p) => ({
    up: { theta: Math.round(p.theta * 4) / 4, l: p.l, R: s.box },
  }));
  return {
    points,
    l: points[points.length - 1]!.l,
    alpha: computeAlpha(cols)!.alpha * 1000,
    time: lab.state.t,
  };
}

/** The scale is read to 1 mm, so a difference must be more than two of them to count. */
export const CLEAR = 0.2;
export const compare = (changed: number, usual: number) => verdictOf(changed, usual, CLEAR);
