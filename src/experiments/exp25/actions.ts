/**
 * What the student does with the apparatus: the flame, the stirrer, the time speed and the open
 * limb M (raised or lowered on its stand, which moves the mercury in C).
 */
import { touch, useRun, type Speed } from './run';
import type { Flame } from '../../sim/gasLab';
import { notify, patchProcedure, useGame } from './game';
import { GAS_PARAMS } from '../../sim/gasParams';
import { speedBeforeNear, clearSpeedBeforeNear } from './driver';

const lab = () => useRun.getState().lab;

/** The Bunsen flame: off, a small flame that holds the temperature, or full. */
export function setFlame(f: Flame): void {
  lab().setFlame(f);
  // on Hold the bath sits still: give back the speed the near-target brake took away
  const back = speedBeforeNear();
  if (f === 'hold' && back !== null && useRun.getState().speed < back) {
    useRun.setState({ speed: back });
    notify({ icon: '⏩', lines: [{ key: 'temp.speedRestored', vars: { x: back } }] });
  }
  if (f === 'hold') clearSpeedBeforeNear();
  touch();
}

/** The "C is not at P" warning goes once the mercury touches P. */
function clearMarkWarning(): void {
  const g = useGame.getState();
  if (
    g.feedback?.key === 'level.refused.offMark' &&
    Math.abs(lab().offMark()) <= GAS_PARAMS.tags.offMarkMm
  )
    useGame.setState({ feedback: null });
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
  clearMarkWarning();
  touch();
}

/** Put the open limb at H, mm on the stand (the slider). */
export function setLimb(H: number): void {
  lab().setLimb(H);
  clearMarkWarning();
  touch();
}

/** The mercury levels now, mm on the rule. */
export function levels(): { c: number; m: number; limb: number } {
  const l = lab().levels();
  return { c: l.c, m: l.m, limb: lab().state.limb };
}
