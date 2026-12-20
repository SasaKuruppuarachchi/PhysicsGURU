/**
 * The student's moves on the optical bench: slide a pin, the mirror or the card along the rule,
 * move the eye sideways or nearer. Moving a pin means the eye must be moved to both sides again
 * before no parallax can be judged.
 */
import { LENS_PARAMS as P } from '../../sim/lensParams';
import { LENS_AT } from './content';
import { touch, useRun } from './run';
import { useGame } from './game';

const bench = () => useRun.getState().bench;

/** the eye counts as having looked from a side past this share of the slider */
const SIDE = 0.45;

function moved(): void {
  useRun.setState({ swung: { left: false, right: false } });
  useGame.setState({ feedback: null });
  touch();
}

/** Limits of each slide, cm on the rule (an item never passes the lens or the mirror). */
export function range(what: 'object' | 'search' | 'mirror' | 'pinB' | 'card'): [number, number] {
  const b = bench();
  switch (what) {
    case 'object':
      return [LENS_AT + 2, 97];
    case 'search':
      return [0, LENS_AT - 2];
    case 'mirror':
      return [LENS_AT - 25, LENS_AT - 2];
    case 'pinB':
      return [0, (b.state.mirror ?? LENS_AT - 2) - 1];
    case 'card':
      return [LENS_AT - 30, LENS_AT - 2];
  }
}

const clampTo = (x: number, [lo, hi]: [number, number]) =>
  Math.round(Math.min(hi, Math.max(lo, x)) * 10) / 10;

export function setObject(x: number): void {
  bench().setObject(clampTo(x, range('object')));
  moved();
}

export function setSearch(x: number): void {
  bench().setSearch(clampTo(x, range('search')));
  moved();
}

export function setMirror(x: number): void {
  const b = bench();
  b.setMirror(clampTo(x, range('mirror')));
  // pin B stays on the eye side of the mirror
  if (b.state.pinB !== null) b.setPinB(clampTo(b.state.pinB, range('pinB')));
  moved();
}

export function setPinB(x: number): void {
  bench().setPinB(clampTo(x, range('pinB')));
  moved();
}

export function setCard(x: number): void {
  useRun.setState({ card: clampTo(x, range('card')) });
  useGame.setState({ feedback: null });
  touch();
}

/** The eye sideways, −1 … 1 of the slider (± P.eyeSideCm). */
export function setEyeSide(side: number): void {
  const b = bench();
  b.setEye(side);
  const sw = useRun.getState().swung;
  if (side <= -SIDE && !sw.left) useRun.setState({ swung: { ...sw, left: true } });
  else if (side >= SIDE && !sw.right) useRun.setState({ swung: { ...sw, right: true } });
  touch();
}

/** The eye's distance behind the nearest pin, cm. */
export function setEyeBack(cm: number): void {
  const b = bench();
  b.setEye(b.state.eyeSide, Math.round(Math.min(60, Math.max(8, cm))));
  touch();
}

export function eyeSwung(): boolean {
  const s = useRun.getState().swung;
  return s.left && s.right;
}

/** The mirror method: the search pin goes into the clamp as pin B, the mirror onto the rule. */
export function startMirrorMethod(): void {
  const b = bench();
  if (b.state.mirror !== null) return;
  b.setSearch(null);
  b.setMirror(LENS_AT - 8);
  b.setPinB(LENS_AT - 30);
  moved();
}

/** Real images: the search pin back on its foot, the mirror off the rule. */
export function startSearchMethod(): void {
  const b = bench();
  b.setMirror(null);
  b.setPinB(null);
  if (b.state.search === null) b.setSearch(22);
  moved();
}

export const EYE_SIDE_CM = P.eyeSideCm;
