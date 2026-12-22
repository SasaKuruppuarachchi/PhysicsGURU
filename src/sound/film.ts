/**
 * The sounds of a theory film (D83): cues at story times, and what goes on in the background as a
 * function of the story time. The players of the short and the long film call `follow` each frame.
 */
import type { LabelSpec } from '../engine/theory';
import { bed, hit } from './player';
import { BEDS, type Bed, type Hit } from './synth';

export interface FilmSounds {
  hits: readonly { at: number; hit: Hit; level?: number }[];
  beds: (t: number) => Partial<Record<Bed, number>>;
  /** what is inside a vessel: 0 while its wall is closed … 1 when it is cut open (D85) */
  open?: (t: number) => Partial<Record<Bed | Hit, number>>;
}

/**
 * What every film sounds by itself: a word when a caption comes, a note for each part of the
 * relation, a chime for the answer and for the unknown. A film adds what happens on its bench.
 */
export function wordHits(labels: readonly LabelSpec[], answerAt?: number): FilmSounds['hits'] {
  const of = (l: LabelSpec): Hit | null =>
    l.id === 'unknown'
      ? 'found'
      : l.cls === 'eq' || l.cls.startsWith('term')
        ? 'part'
        : l.cls === 'cap'
          ? 'word'
          : null;
  const hits = labels.flatMap((l) => {
    const h = of(l);
    return h ? [{ at: l.from, hit: h }] : [];
  });
  if (answerAt !== undefined) hits.push({ at: answerAt, hit: 'found' });
  return hits.sort((a, b) => a.at - b.at);
}

/** Cues the story passed on its way from `a` to `b` (forwards only; a jump plays nothing). */
export const passed = (s: Pick<FilmSounds, 'hits'>, a: number, b: number) =>
  s.hits.filter((h) => h.at > a && h.at <= b);

/** These go on while the picture stands still; everything else is movement and stops with it. */
const AMBIENT: readonly Bed[] = ['flame', 'boil', 'fan', 'steam', 'trickle'];

/** The background at story time `t`; softer, and only what goes on by itself, in a still picture. */
export function background(s: FilmSounds | null, t: number, moving: boolean): void {
  const now = s?.beds(t) ?? {};
  const open = s?.open?.(t) ?? {};
  for (const b of BEDS)
    bed(b, (now[b] ?? 0) * (moving ? 1 : AMBIENT.includes(b) ? 0.4 : 0), open[b] ?? 1);
}

export function follow(s: FilmSounds, from: number, to: number, moving: boolean): void {
  for (const h of passed(s, from, to)) hit(h.hit, h.level, s.open?.(to)[h.hit] ?? 1);
  background(s, to, moving);
}
