/** What the student has done so far, from the stored attempts: XP and each practical's best. */
import { useEffect, useState } from 'react';
import { listAttempts } from '../storage/db';
import { rewards } from '../progress/rewards';
import { EXPERIMENTS, inHomeOrder, type ExperimentEntry } from '../engine/registry';

export interface Progress {
  /** with the bonuses (D87) */
  xp: number;
  /** weeks in a row */
  streak: number;
  /** best total (0..1) by experiment id */
  best: Record<string, number>;
  done: number;
  /** the last practical taken (null: none yet) */
  last: string | null;
}

export function useProgress(): Progress | null {
  const [p, setP] = useState<Progress | null>(null);
  useEffect(() => {
    let live = true;
    void listAttempts().then((l) => {
      if (!live || !l.length) return;
      const best: Record<string, number> = {};
      for (const r of l) best[r.experimentId] = Math.max(best[r.experimentId] ?? 0, r.total);
      const r = rewards(l);
      const last = l.reduce((a, b) =>
        (b.finishedAt ?? b.startedAt) > (a.finishedAt ?? a.startedAt) ? b : a,
      ).experimentId;
      setP({
        xp: r.xp,
        streak: r.streak,
        best,
        done: EXPERIMENTS.filter((e) => best[e.id] !== undefined).length,
        last,
      });
    });
    return () => {
      live = false;
    };
  }, []);
  return p;
}

/** The practical to suggest after `last`: the next one in the list that is not done yet. */
export function suggestNext(
  last: string | null,
  best: Record<string, number>,
): ExperimentEntry | undefined {
  const all = inHomeOrder();
  const i = all.findIndex((e) => e.id === last);
  const round = [...all.slice(i + 1), ...all.slice(0, i + 1)];
  return round.find((e) => best[e.id] === undefined && e.id !== last) ?? all[i + 1];
}
