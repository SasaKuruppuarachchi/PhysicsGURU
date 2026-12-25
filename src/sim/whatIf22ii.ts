/**
 * "What if?" tests for Experiment 22(ii) (D94): one virtual image of the concave lens found twice on
 * the same bench, with one thing changed. Pin B is moved until its image in the plane mirror shows no
 * parallax against the lens's image; then v = y − x, as in the practical. Pure TypeScript.
 */
import type { LensBench } from './lensBench';
import { LENS_PARAMS as P } from './lensParams';
import { focalFrom, LENS_AT, trueBench, type Setup22 } from './whatIf22i';

export interface Setup22ii extends Pick<Setup22, 'kind' | 'f' | 'u'> {
  /** from the lens to the mirror when x is read, cm */
  x: number;
  /** after that the mirror is pushed this much towards the lens, and nobody notices, cm */
  push: number;
}

export const NORMAL: Setup22ii = { kind: 'concave', f: 20, u: 12, x: 8, push: 0 };

/** One thing changed in each. */
export const CHANGES = {
  far: { ...NORMAL, u: 30 },
  // two of the same lens, one against the other: 1/f = 1/20 + 1/20
  two: { ...NORMAL, f: 10 },
  convex: { ...NORMAL, kind: 'convex', f: -20 },
  mirror: { ...NORMAL, x: 12 },
  push: { ...NORMAL, push: 2 },
} satisfies Record<string, Setup22ii>;
export type ChangeId = keyof typeof CHANGES;
export const CHANGE_IDS = Object.keys(CHANGES) as ChangeId[];

/** Everything in its place, and pin B matched against the lens's image. */
export function readyBench(s: Setup22ii): LensBench {
  const b = trueBench(s.kind, s.f);
  b.state.object = LENS_AT + s.u;
  b.setMirror(LENS_AT - s.x + s.push);
  b.setPinB(b.idealMatch()!);
  return b;
}

export interface Outcome22ii {
  /** from the lens to the image as it is worked out, cm */
  v: number;
  /** the focal length worked out from this one pair, sheets' sign, cm */
  f: number;
}

const nearest = (x: number) => Math.round(x / P.readCm) * P.readCm;

export function runSetup(s: Setup22ii): Outcome22ii {
  const b = readyBench(s);
  const y = nearest(b.state.mirror! - b.state.pinB!);
  // x was read before the mirror was pushed
  const v = y - s.x;
  return { v, f: focalFrom(s.u, v) };
}

export { CLEAR, compare } from './whatIf22i';
