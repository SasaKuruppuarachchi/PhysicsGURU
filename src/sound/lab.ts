/**
 * The sounds of a practical (D83, D84): a list of what to watch in its run store, and what is heard
 * when it changes. No step knows about sound; the practical only fills in the list.
 */
import type { StoreApi } from 'zustand';
import { bed, hit, quiet } from './player';
import { BEDS, type Bed, type Hit } from './synth';

export interface Mark<R> {
  hit: Hit;
  level?: number;
  /** heard only when the value grows (a key closes, a piece more); else at every change */
  up?: boolean;
  of: (r: R) => number | string | boolean | null;
}
export interface LabSounds<R> {
  marks: readonly Mark<R>[];
  /** what goes on now, 0 … 1 each; what is not named is silent */
  beds?: (r: R, stage: string) => Partial<Record<Bed, number>>;
  /** what is inside a vessel: false while its wall is closed, true in the cross-section (D85) */
  open?: (r: R) => Partial<Record<Bed | Hit, boolean>>;
}

/** A rider moved on the beam: there are dozens of them in one weighing, so hardly louder than a tick. */
export const RIDER = 0.14;

/** the marks nearly every practical has */
export const placed = <R extends { placed: object }>(): Mark<R> => ({
  hit: 'place',
  up: true,
  of: (r) => Object.values(r.placed).filter(Boolean).length,
});
export const riders = <R extends { riders: number[] }>(): Mark<R> => ({
  hit: 'clink',
  level: RIDER,
  of: (r) => r.riders.join(),
});
export const wires = <R extends { wires: readonly unknown[] }>(): Mark<R> => ({
  hit: 'key',
  level: 0.6,
  up: true,
  of: (r) => r.wires.length,
});

/** A slide or a knob: a soft tick each time it has moved on by `step`. */
export const ticks = <R>(step: number, of: (r: R) => number | null): Mark<R> => ({
  hit: 'tick',
  of: (r) => {
    const x = of(r);
    return x === null ? null : Math.round(x / step);
  },
});

/** The hits between two moments of the same attempt. */
export function changes<R>(s: LabSounds<R>, before: readonly unknown[], now: R) {
  const values = s.marks.map((m) => m.of(now));
  const hits = s.marks.filter((m, i) => {
    const [a, b] = [before[i], values[i]];
    return a !== b && (!m.up || Number(b) > Number(a));
  });
  return { values, hits };
}

/** `listen` for LabShell: starts listening and returns the stop. */
export function listenTo<R extends { seed: number }>(
  run: StoreApi<R>,
  session: StoreApi<{ stage: string }>,
  s: LabSounds<R>,
): () => () => void {
  return () => {
    let r = run.getState();
    let before: unknown[] = s.marks.map((m) => m.of(r));
    const beds = () => {
      const now = s.beds?.(run.getState(), session.getState().stage) ?? {};
      const open = s.open?.(run.getState()) ?? {};
      for (const b of BEDS) bed(b, now[b] ?? 0, open[b] === false ? 0 : 1);
    };
    beds();
    const off = run.subscribe((next) => {
      const { values, hits } = changes(s, before, next);
      // a new attempt: no sounds for what is put back
      const open = s.open?.(next) ?? {};
      if (next.seed === r.seed)
        for (const m of hits) hit(m.hit, m.level, open[m.hit] === false ? 0 : 1);
      r = next;
      before = values;
      beds();
    });
    const offStage = session.subscribe((g, p) => {
      if (g.stage !== p.stage) beds();
    });
    return () => {
      off();
      offStage();
      quiet();
    };
  };
}
