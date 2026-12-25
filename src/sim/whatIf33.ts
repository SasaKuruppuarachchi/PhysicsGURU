/**
 * "What if?" tests for Experiment 33 (D94): the same metre bridge twice, with one thing changed. The
 * numbers a student sees come from these runs; the 3D scene plays the changed bridge.
 * Pure TypeScript.
 */
import { MetreBridgeLab, type BridgeHidden } from './bridgeLab';
import { BRIDGE_PARAMS as P } from './bridgeParams';
import { singleR } from './bridgeCalc';
import { verdictOf } from './verdict';

export interface Setup {
  /** the unknown, Ω */
  R: number;
  /** the box, Ω */
  Rp: number;
  boxGap: 'left' | 'right';
  /** equal cells in series */
  cells: 1 | 2;
  /** times the jockey was dragged along the left half of the wire before the reading */
  drags: number;
  /** the protective resistor is there while the balance is looked for */
  protect: boolean;
}

/** one cell and the bridge's own wire, the same in every test */
const RHO = 0.02;
const END_CM = { A: 1, B: 0.4 };
const CELL = { E: 1.5, r: 0.9 };
/** the stretch that is scraped, cm */
export const DRAGGED = { from: 5, to: 50 };

export const NORMAL: Setup = {
  R: 6,
  Rp: 4,
  boxGap: 'left',
  cells: 1,
  drags: 0,
  protect: true,
};

/** One thing changed in each. */
export const CHANGES = {
  /** twice the diameter: four times the area, a quarter of the resistance */
  thick: { ...NORMAL, R: NORMAL.R / 4 },
  cells: { ...NORMAL, cells: 2 },
  swap: { ...NORMAL, boxGap: 'right' },
  far: { ...NORMAL, Rp: 1 },
  bare: { ...NORMAL, protect: false },
  drag: { ...NORMAL, drags: 50 },
} satisfies Record<string, Setup>;
export type ChangeId = keyof typeof CHANGES;
export const CHANGE_IDS = Object.keys(CHANGES) as ChangeId[];

/** The bridge, wired and with R′ set, before the first touch. */
export function readyBridge(s: Setup): MetreBridgeLab {
  const lab = new MetreBridgeLab({ seed: 33, boxGap: s.boxGap, unknownR: s.R });
  const hidden: BridgeHidden = {
    R: s.R,
    rhoPerCm: RHO,
    endA: END_CM.A * RHO,
    endB: END_CM.B * RHO,
    endACm: END_CM.A,
    endBCm: END_CM.B,
    E0: CELL.E * s.cells,
    r: CELL.r * s.cells,
  };
  lab.hidden = hidden;
  lab.state.E = hidden.E0;
  lab.setBoxTo(s.Rp);
  lab.setK1(!s.protect);
  return lab;
}

/** One stroke of the pressed jockey along the left half, to the other end of that stretch. */
export function dragOnce(lab: MetreBridgeLab): void {
  lab.press(true);
  lab.moveJockey(lab.state.x < (DRAGGED.from + DRAGGED.to) / 2 ? DRAGGED.to : DRAGGED.from);
}
export function dragAll(lab: MetreBridgeLab, times: number): void {
  if (!times) return;
  lab.press(false);
  lab.moveJockey(DRAGGED.from);
  for (let i = 0; i < times; i++) dragOnce(lab);
  lab.press(false);
}

/** Where the needle comes to rest with the jockey at x, divisions; it cannot pass its stop. */
export function needleAt(lab: MetreBridgeLab, x: number): number {
  const s = lab.state;
  const was = { x: s.x, pressed: s.pressed, k2: s.k2 };
  Object.assign(s, { x, pressed: true, k2: true });
  const d = lab.targetDeflection();
  Object.assign(s, was);
  return Math.max(-P.fullScale, Math.min(P.fullScale, d));
}

export interface Outcome {
  /** balance length from A as read on the millimetre scale, cm */
  l: number;
  /** what the student works out from this reading, each resistance over its own length, Ω */
  R: number;
  /** needle against jockey position */
  curve: { x: number; needle: number }[];
}

export function runSetup(s: Setup): Outcome {
  const lab = readyBridge(s);
  dragAll(lab, s.drags);
  const l = Math.round(lab.balancePoint()! * 10) / 10;
  const curve = Array.from({ length: 51 }, (_, i) => ({ x: i * 2, needle: needleAt(lab, i * 2) }));
  curve.push({ x: l, needle: 0 });
  curve.sort((a, b) => a.x - b.x);
  return { l, R: singleR({ Rp: s.Rp, l: s.boxGap === 'left' ? l : 100 - l }), curve };
}

/**
 * Where a student touches the wire: every 10 cm from A until the needle changes side, then twice
 * between the last two, then the balance point itself.
 */
export function hunt(lab: MetreBridgeLab): number[] {
  const side = (x: number) => Math.sign(needleAt(lab, x));
  const from = side(1);
  const xs: number[] = [];
  let [a, b] = [0, 10];
  for (; b < 100; b += 10) {
    xs.push(b);
    if (side(b) !== from) break;
    a = b;
  }
  for (let i = 0; i < 2; i++) {
    const mid = Math.round((a + b) / 2);
    xs.push(mid);
    if (side(mid) === from) a = mid;
    else b = mid;
  }
  return [...xs, lab.balancePoint()!];
}

/** The scale is read to 1 mm, so a difference must be more than two of them to count. */
export const CLEAR = 0.2;
export const compare = (changed: number, usual: number) => verdictOf(changed, usual, CLEAR);
