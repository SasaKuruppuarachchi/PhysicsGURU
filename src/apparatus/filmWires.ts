/**
 * What the circuit films (sheets 33, 35, 37) share, as pure functions of time: the path the
 * current takes, the jockey's touches, and the lab simulation run once along the film's script, so
 * that every needle and current in the picture is the real circuit's.
 */
import * as THREE from 'three';
import { ramp } from './film';

export type P3 = readonly [number, number, number];

/** The points of a connecting wire, arched as `ConnectingWire` (MetreBridge.tsx) draws it. */
export function wirePts(a: THREE.Vector3, b: THREE.Vector3, rise = 0.06, n = 18): THREE.Vector3[] {
  const mid = a.clone().add(b).multiplyScalar(0.5);
  mid.y = Math.max(a.y, b.y) + rise + 0.08 * a.distanceTo(b);
  return new THREE.QuadraticBezierCurve3(a, mid, b).getPoints(n);
}

/** A path through points, walked by length. */
export class Track {
  readonly pts: THREE.Vector3[];
  readonly length: number;
  private readonly cum: number[] = [0];
  constructor(pts: readonly THREE.Vector3[]) {
    this.pts = pts.filter((p, i) => i === 0 || p.distanceTo(pts[i - 1]!) > 1e-5);
    for (let i = 1; i < this.pts.length; i++)
      this.cum.push(this.cum[i - 1]! + this.pts[i]!.distanceTo(this.pts[i - 1]!));
    this.length = this.cum.at(-1)!;
  }
  /** the point s metres along, and the direction there */
  at(s: number, out: THREE.Vector3, dir: THREE.Vector3): void {
    let lo = 0;
    let hi = this.pts.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (this.cum[m]! <= s) lo = m;
      else hi = m;
    }
    const [a, b] = [this.pts[lo]!, this.pts[hi]!];
    out.lerpVectors(a, b, (s - this.cum[lo]!) / (this.cum[hi]! - this.cum[lo]!));
    dir.subVectors(b, a).normalize();
  }
}

/** One touch of the jockey on the wire at x cm, from `down` to `up` seconds. */
export interface Touch {
  x: number;
  down: number;
  up: number;
}

/** Where the jockey is: lifted and carried from touch to touch, never dragged along the wire. */
export function jockey(touches: readonly Touch[], place: (x: number) => THREE.Vector3) {
  const LIFT = 0.022;
  return (t: number): { pos: THREE.Vector3; x: number; pressed: boolean } => {
    let i = touches.findIndex((c) => t < c.up);
    if (i < 0) i = touches.length - 1;
    const c = touches[i]!;
    const before = touches[Math.max(0, i - 1)]!;
    const pos = place(c.x);
    if (t >= c.down && t < c.up) return { pos, x: c.x, pressed: true };
    if (t >= c.up) {
      pos.y += LIFT * ramp(t, c.up, c.up + 0.2);
      return { pos, x: c.x, pressed: false };
    }
    if (i === 0) {
      pos.y += LIFT * (1 - ramp(t, c.down - 0.35, c.down));
      return { pos, x: c.x, pressed: false };
    }
    const u = ramp(t, before.up + 0.08, c.down - 0.12);
    pos.lerpVectors(place(before.x), pos, u);
    pos.y +=
      LIFT * ramp(t, before.up, before.up + 0.15) * (1 - ramp(t, c.down - 0.15, c.down)) +
      0.03 * Math.sin(Math.PI * u);
    return { pos, x: before.x + (c.x - before.x) * u, pressed: false };
  };
}

const DT = 0.01;

/** Runs a lab along the film and keeps the values asked for, 100 a second. */
export function record<K extends string>(
  duration: number,
  step: (t: number) => Record<K, number>,
): Record<K, (t: number) => number> & { total: Record<K, (t: number) => number> } {
  const n = Math.ceil(duration / DT) + 2;
  const val = {} as Record<K, Float64Array>;
  const sum = {} as Record<K, Float64Array>;
  for (let i = 0; i < n; i++) {
    const v = step(i * DT);
    for (const k of Object.keys(v) as K[]) {
      val[k] ??= new Float64Array(n);
      sum[k] ??= new Float64Array(n);
      val[k][i] = v[k];
      sum[k][i] = (i ? sum[k][i - 1]! : 0) + v[k] * DT;
    }
  }
  const read = (a: Float64Array) => (t: number) => {
    const f = Math.min(n - 1.001, Math.max(0, t / DT));
    const i = Math.floor(f);
    return a[i]! + (a[i + 1]! - a[i]!) * (f - i);
  };
  const out = {} as Record<K, (t: number) => number>;
  const total = {} as Record<K, (t: number) => number>;
  for (const k of Object.keys(val) as K[]) {
    out[k] = read(val[k]);
    total[k] = read(sum[k]);
  }
  return { ...out, total };
}

/** A point of an item that is turned by `turn` about its own axis (its terminals). */
export function turned(at: THREE.Vector3, p: readonly [number, number, number], turn: number) {
  return new THREE.Vector3(...p).applyAxisAngle(new THREE.Vector3(0, 1, 0), turn).add(at);
}
