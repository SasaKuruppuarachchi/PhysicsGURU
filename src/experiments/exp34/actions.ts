/**
 * What the student does with the apparatus: the flame, the stirrer, the keys, the plugs of the
 * box and the jockey. A tap puts the jockey down for a moment; moving it while it is down drags
 * it along the wire.
 */
import { ALPHA_PARAMS } from '../../sim/alphaParams';
import { CONFIG } from './content';
import { touch, useRun, type Speed } from './run';
import type { Flame } from '../../sim/alphaLab';
import { addMistake, patchProcedure, useGame } from './game';

const lab = () => useRun.getState().lab;

export function setK2(closed: boolean): void {
  lab().setK2(closed);
  touch();
}

export function setK1(closed: boolean): void {
  lab().setK1(closed);
  touch();
}

/** Pull a plug out (adds its coil to R) or push it in. */
export function setPlug(i: number, out: boolean): void {
  lab().setPlug(i, out);
  touch();
}

/** Lift the jockey now (ends a tap or a hold). */
export function liftJockey(): void {
  lab().press(false);
  useRun.setState({ tapLeft: null, holdFor: null });
  touch();
}

/** Move the jockey lifted to x, cm (the nudge buttons). */
export function moveLifted(x: number): void {
  if (lab().state.pressed) liftJockey();
  lab().moveJockey(Math.round(x * 100) / 100);
  touch();
}

/** Tap the jockey where it is: down for a moment, then up by itself. */
export function tapHere(): void {
  if (lab().state.pressed) return;
  pressDown();
  useRun.setState({ tapLeft: CONFIG.minTap * 1.7, holdFor: null });
}

function pressDown(): void {
  lab().press(true);
  // the first touch after a new R with k₁ closed: no protection for the galvanometer
  if (lab().state.log.noProtection > 0) addMistake('no_protection');
  touch();
}

/** Finger down on the wire at x: the jockey goes there lifted, then touches the wire. */
export function wireDown(x: number): void {
  if (lab().state.pressed) liftJockey();
  lab().moveJockey(x);
  pressDown();
  useRun.setState({ holdFor: 0, tapLeft: null });
}

/** Finger moved while down: the jockey slides along the wire (and scrapes it). */
export function wireMove(x: number): void {
  if (useRun.getState().holdFor === null) return;
  lab().moveJockey(x);
  touch();
}

/** Finger up: a short touch stays down a little longer so the needle can show its side. */
export function wireUp(): void {
  const held = useRun.getState().holdFor;
  if (held === null) return;
  if (held < CONFIG.minTap) useRun.setState({ holdFor: null, tapLeft: CONFIG.minTap - held });
  else liftJockey();
}

/** Where the jockey is, and whether it is on the wire. */
export function jockey(): { x: number; pressed: boolean } {
  const s = lab().state;
  return { x: s.x, pressed: s.pressed };
}

/** The coils of the box, Ω. */
export const COILS = ALPHA_PARAMS.coils;

/** The stage owns the balance: only there do taps count. */
export function balancing(): boolean {
  return useGame.getState().stage === 'balance';
}

/** The Bunsen flame: off, a small flame that holds the temperature, or full. */
export function setFlame(f: Flame): void {
  lab().setFlame(f);
  touch();
}

/** Start or stop stirring (kept up until stopped). */
export function setStir(on: boolean): void {
  useRun.setState({ stirOn: on });
  if (on) {
    lab().stir();
    patchProcedure({ stirs: useGame.getState().procedure.stirs + 1 });
  }
  touch();
}

/** Time speed (only offered while waiting on the bath). */
export function setSpeed(speed: Speed): void {
  useRun.setState({ speed });
}
