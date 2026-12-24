import { useEffect, useState } from 'react';
import { listAttempts } from '../storage/db';
import type { AttemptRecord } from '../storage/attempt';
import { rewards, type Rewards } from './rewards';

/** The rewards from the stored attempts, with `rec` (just finished) whether it is saved yet or not. */
export function useRewards(rec: AttemptRecord | null = null): Rewards | null {
  const [r, setR] = useState<Rewards | null>(null);
  useEffect(() => {
    let live = true;
    void listAttempts().then((l) => {
      if (live) setR(rewards(rec ? [...l.filter((x) => x.id !== rec.id), rec] : l));
    });
    return () => {
      live = false;
    };
  }, [rec]);
  return r;
}
