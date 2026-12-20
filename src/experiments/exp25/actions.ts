/**
 * What the student does with the apparatus: the flame, the stirrer, the time speed and the open
 * limb M (raised or lowered on its stand, which moves the mercury in C).
 */
import { touch, useRun, type Speed } from './run';
import type { Flame } from '../../sim/gasLab';
import { patchProcedure, useGame } from './game';

const lab = () => useRun.getState().lab;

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

/** Raise (+) or lower (−) the open limb M by d mm. */
export function moveLimb(d: number): void {
  lab().setLimb(lab().state.limb + d);
  touch();
}

/** Put the open limb at H, mm on the stand (the slider). */
export function setLimb(H: number): void {
  lab().setLimb(H);
  touch();
}

/** The mercury levels now, mm on the rule. */
export function levels(): { c: number; m: number; limb: number } {
  const l = lab().levels();
  return { c: l.c, m: l.m, limb: lab().state.limb };
}
