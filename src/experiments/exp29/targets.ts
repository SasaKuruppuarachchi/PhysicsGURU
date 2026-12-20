/**
 * The temperatures sheet 29 aims for, from the student's own readings (practice mode shows them):
 * θ₁ about 5 °C below the room, and θ₂ as far above the room as θ₁ was below it, so that the
 * heat gained from the room early on is about the heat lost to it later (important note 5).
 */
import { CONFIG } from './content';
import { currentTrial, useGame } from './game';

const r1 = (x: number) => Math.round(x * 10) / 10;

export function theta1Target(): number | null {
  const room = useGame.getState().readings.room;
  return room ? r1(room.value - CONFIG.startBelow) : null;
}

/** θ + (θ − θ₁): mirrors the student's own θ₁ (θ + 5 °C before θ₁ is read). */
export function theta2Target(): number | null {
  const room = useGame.getState().readings.room;
  if (!room) return null;
  const theta1 = currentTrial().theta1;
  const below = theta1 ? room.value - theta1.value : CONFIG.endAbove;
  return r1(room.value + below);
}

/** Off the target by more than the tolerance: which way, or null when near enough. */
export function offTarget(now: number, target: number | null): 'high' | 'low' | null {
  if (target === null) return null;
  const tol = CONFIG.targetTol + 0.05;
  return now > target + tol ? 'high' : now < target - tol ? 'low' : null;
}
