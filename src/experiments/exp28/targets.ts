/**
 * The temperatures sheet 28 aims for, from the student's own readings (practice mode shows them):
 * θ₁ about 5 °C above the room, and θ₂ as far below the room as θ₁ was above it, so that the
 * heat lost to the room early on is about the heat gained from it later.
 */
import { CONFIG } from './content';
import { currentTrial, useGame } from './game';

const r1 = (x: number) => Math.round(x * 10) / 10;

export function theta1Target(): number | null {
  const room = useGame.getState().readings.room;
  return room ? r1(room.value + CONFIG.startAbove) : null;
}

/** θ − (θ₁ − θ): mirrors the student's own θ₁ (θ − 5 °C before θ₁ is read). */
export function theta2Target(): number | null {
  const room = useGame.getState().readings.room;
  if (!room) return null;
  const theta1 = currentTrial().theta1;
  const above = theta1 ? theta1.value - room.value : CONFIG.endBelow;
  return r1(room.value - above);
}

/** Off the target by more than the tolerance: which way, or null when near enough. */
export function offTarget(now: number, target: number | null): 'high' | 'low' | null {
  if (target === null) return null;
  const tol = CONFIG.targetTol + 0.05; // a reading at exactly ±1 °C is near enough
  return now > target + tol ? 'high' : now < target - tol ? 'low' : null;
}
