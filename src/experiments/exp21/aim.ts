/**
 * Pointing the telescope for the student at the start of an adjusting step: at the bright wall
 * for the cross-wires, at the window with the far tree for parallel light. It turns there in
 * view (the camera turns with it), so the student sees what it is pointed at.
 */
import { wrap180 } from '../../sim/spectroCalc';
import { spectro, touch } from './run';

/** telescope directions, degrees */
export const WALL_AT = 60;
export const WINDOW_AT = 40;

const TURN_MS = 1100;
let raf = 0;

/** Not through `act`: passing an image on the way is not the student's find, so no cheer. */
function set(deg: number): void {
  spectro().setTelescope(deg);
  touch();
}

export function turnTo(deg: number): void {
  if (typeof requestAnimationFrame === 'undefined') {
    set(deg);
    return;
  }
  cancelAnimationFrame(raf);
  const from = spectro().state.telescope;
  const by = wrap180(deg - from);
  const b0 = spectro();
  const start = performance.now();
  const step = () => {
    // another attempt or a student's own turn takes over
    if (spectro() !== b0) return;
    const u = Math.min(1, (performance.now() - start) / TURN_MS);
    set(from + by * u * u * (3 - 2 * u));
    if (u < 1) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
}

export function stopTurning(): void {
  if (typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(raf);
}
