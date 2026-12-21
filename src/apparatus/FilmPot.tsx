/**
 * What the two potentiometer films (sheets 35 and 37) share: the current along the 4 m wire, the
 * slope of light over it (its height is the potential, falling evenly from A to B), and a cell's
 * emf as a bar that hangs from A's level: on the wire it just fits where the drop from A equals it.
 */
import * as THREE from 'three';
import { ACC, POT, potRow, potWirePos } from './Potentiometer';
import { KEY } from './MetreBridge';
import { Beams, Flow, type FilmClock } from './FilmSet';
import { Current, Slope, type SlopePiece } from './FilmCircuit';
import { Track, wirePts } from './filmWires';

/** where the potentiometer and its driver stand on the bench of sheets 35 and 37 (theory.test.ts) */
export const POT_BENCH = {
  pot: new THREE.Vector3(0, 0, -0.03),
  acc: new THREE.Vector3(-0.5, 0, -0.29),
} as const;

const at = (p: readonly [number, number, number]) => new THREE.Vector3(...p).add(POT_BENCH.pot);
/** the foot of the slope: just above the wire at x cm from A */
export const onPot = (cm: number) => {
  const p = at(potWirePos(cm));
  p.y += 0.002;
  return p;
};
/** the point of row `row` at x cm along (0 … 100, counted from A) */
const onRow = (row: number, cm: number) => {
  const p = at([(row % 2 === 0 ? 1 : -1) * (-0.5 + cm / 100), POT.wireY, POT.rows[row]!]);
  p.y += 0.002;
  return p;
};
export const POSTS = { A: at(POT.posts.A), B: at(POT.posts.B) };

/** height of the picture for one volt, m */
export const PER_VOLT = 0.12;

/** The slope over the four wires for a potential gradient k (V/cm). */
export function slopeOf(k: number): { pieces: SlopePiece[]; top: number } {
  const h = (cm: number) => PER_VOLT * k * (POT.wireCm - cm);
  const pieces: SlopePiece[] = [];
  for (let row = 0; row < 4; row++) {
    pieces.push({ a: onRow(row, 0), b: onRow(row, 100), ha: h(row * 100), hb: h(row * 100 + 100) });
    // round the copper strip to the next wire: no drop in the copper
    if (row < 3)
      pieces.push({
        a: onRow(row, 100),
        b: onRow(row + 1, 0),
        ha: h(row * 100 + 100),
        hb: h(row * 100 + 100),
      });
  }
  return { pieces, top: h(0) };
}

/** The driver's loop: accumulator +, its key, A, the 4 m of wire, B, accumulator −. */
export function driverTrack(key: THREE.Vector3): Track {
  const k = (p: readonly [number, number, number]) => key.clone().add(new THREE.Vector3(...p));
  const acc = (p: readonly [number, number, number]) =>
    POT_BENCH.acc.clone().add(new THREE.Vector3(...p));
  const rows: THREE.Vector3[] = [];
  for (let row = 0; row < 4; row++) {
    const s = row % 2 === 0 ? 1 : -1;
    const end = at([s * 0.515, 0.027, POT.rows[row]!]);
    rows.push(at([-s * 0.515, 0.027, POT.rows[row]!]), end);
  }
  return new Track([
    ...wirePts(acc(ACC.plus), k(KEY.a)),
    ...wirePts(k(KEY.b), POSTS.A),
    ...rows,
    ...wirePts(POSTS.B, acc(ACC.minus)),
  ]);
}

/** Arrowheads: metres a second for each ampere. */
export const SPEED = 1.7;

export function DriverCurrent({
  clock,
  track,
  charge,
  current,
}: {
  clock: FilmClock;
  track: Track;
  /** ampere-seconds so far, and amperes now */
  charge: (t: number) => number;
  current: (t: number) => number;
}) {
  return (
    <Current
      clock={clock}
      track={track}
      n={86}
      color="#ffa51f"
      moved={(t) => charge(t) * SPEED}
      size={(t) => current(t) * 20}
    />
  );
}

export function PotSlope({
  clock,
  slope,
  grow,
  row,
}: {
  clock: FilmClock;
  slope: ReturnType<typeof slopeOf>;
  grow: (t: number) => number;
  /** the wire over which A's level is drawn (what a drop is counted from); −1 = none */
  row: (t: number) => number;
}) {
  return (
    <>
      <Slope clock={clock} pieces={slope.pieces} top={slope.top} grow={grow} edge={0.0055} />
      <Beams
        clock={clock}
        n={22}
        color="#ffd9a0"
        onTop
        at={(i, t, out) => {
          const r = row(t);
          if (r < 0 || grow(t) < 0.97) return false;
          out.w = 0.0026;
          for (const [p, u] of [
            [out.a, i / 22],
            [out.b, (i + 0.55) / 22],
          ] as const)
            p.copy(onRow(r, u * 100)).y += slope.top;
          return true;
        }}
      />
    </>
  );
}

/** The slope's own point over the jockey: a bright ball (the bar just reaches it, or does not). */
export function SlopeMark({
  clock,
  slope,
  at: place,
}: {
  clock: FilmClock;
  slope: ReturnType<typeof slopeOf>;
  /** cm from A, and 0 … 1 */
  at: (t: number) => { cm: number; show: number };
}) {
  return (
    <Flow
      clock={clock}
      n={1}
      kind="bead"
      color="#ffffff"
      at={(_, t, out) => {
        const { cm, show } = place(t);
        const p = onPot(cm);
        out.x = p.x;
        out.y = p.y + slope.top * (1 - cm / POT.wireCm);
        out.z = p.z;
        out.s = 0.02 * show;
        return show > 0.02;
      }}
    />
  );
}

export interface Bar {
  /** its upper end, at A's level */
  top: THREE.Vector3;
  /** its length, V */
  volts: number;
  /** 0 … 1 */
  show: number;
}

/** A cell's emf (or terminal voltage) as a bar with a cap at both ends. */
export function VoltBar({
  clock,
  at: pose,
  color,
}: {
  clock: FilmClock;
  at: (t: number) => Bar;
  color: string;
}) {
  return (
    <Beams
      clock={clock}
      n={3}
      color={color}
      opacity={1}
      onTop
      at={(i, t, out) => {
        const b = pose(t);
        if (b.show < 0.02) return false;
        const len = b.volts * PER_VOLT;
        if (i === 0) {
          out.w = 0.009 * b.show;
          out.a.copy(b.top);
          out.b.copy(b.top).y -= len;
        } else {
          out.w = 0.006 * b.show;
          const y = b.top.y - (i === 1 ? 0 : len);
          out.a.copy(b.top).setY(y);
          out.b.copy(b.top).setY(y);
          // caps along the wire, so that they lie on the slope's edge
          out.a.x -= 0.02;
          out.b.x += 0.02;
        }
        return true;
      }}
    />
  );
}

/** The wire from A to the jockey lit up: the length that is measured. */
export function WirePath({
  clock,
  cm,
  color,
  show,
  side = 0,
}: {
  clock: FilmClock;
  cm: (t: number) => number;
  color: string;
  show: (t: number) => number;
  /** beside the wire, m: two lengths can lie side by side */
  side?: number;
}) {
  return (
    <Beams
      clock={clock}
      n={7}
      color={color}
      opacity={1}
      at={(i, t, out) => {
        const u = show(t);
        const l = cm(t);
        const row = i >> 1;
        if (u < 0.02 || row > potRow(l)) return false;
        out.w = 0.007 * u;
        if (i % 2 === 0) {
          out.a.copy(onRow(row, 0));
          out.b.copy(onRow(row, Math.min(100, l - row * 100)));
        } else {
          if (row + 1 > potRow(l)) return false;
          out.a.copy(onRow(row, 100));
          out.b.copy(onRow(row + 1, 0));
        }
        out.a.z += side;
        out.b.z += side;
        return true;
      }}
    />
  );
}
