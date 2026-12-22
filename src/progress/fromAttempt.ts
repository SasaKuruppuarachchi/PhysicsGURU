import type { AttemptRecord } from '../storage/attempt';
import type { Result } from './levels';

/** What levels (and sharing) need of a stored attempt; null while it is not finished. */
export function toResult(r: AttemptRecord): Result | null {
  if (!r.finishedAt) return null;
  return {
    id: r.id,
    exp: r.experimentId,
    finishedAt: r.finishedAt,
    mode: r.mode,
    scores: r.scores,
  };
}

export const toResults = (list: readonly AttemptRecord[]): Result[] =>
  list.map(toResult).filter((r): r is Result => r !== null);
