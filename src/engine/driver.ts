/**
 * Fixed-step simulation driver shared by every experiment. Each frame turns real time into a
 * whole number of fixed sim steps (time compression only changes how many run per frame).
 */
import { DT } from '../sim/params';

export const MAX_STEPS_PER_FRAME = 2000;

export interface DriverConfig {
  /** one fixed step; return false to stop this frame (a reading mark was reached) */
  step: () => boolean;
  running: () => boolean;
  /** time compression factor */
  speed: () => number;
  /** every frame, before the steps, with the clamped real delta (also while paused) */
  everyFrame?: (realDelta: number) => void;
}

export interface Driver {
  /** call every frame with the real time since the last frame; `acc` carries leftover sim time */
  driveFrame: (realDelta: number, acc: { v: number }) => void;
  /** run up to `n` steps now (auto-fill, tests); returns false if a step stopped early */
  runSteps: (n: number) => boolean;
}

export function createDriver(cfg: DriverConfig): Driver {
  return {
    driveFrame(realDelta, acc) {
      const d = Math.min(realDelta, 0.1);
      cfg.everyFrame?.(d);
      if (!cfg.running()) {
        acc.v = 0;
        return;
      }
      acc.v += d * cfg.speed();
      let n = Math.min(Math.floor(acc.v / DT), MAX_STEPS_PER_FRAME);
      acc.v -= n * DT;
      while (n-- > 0) {
        if (!cfg.step()) {
          acc.v = 0;
          break;
        }
      }
    },
    runSteps(n) {
      for (let i = 0; i < n; i++) if (!cfg.step()) return false;
      return true;
    },
  };
}
