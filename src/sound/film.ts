/**
 * The sounds of a theory film (D83): cues at story times, and what goes on in the background as a
 * function of the story time. The players of the short and the long film call `follow` each frame.
 */
import { bed, hit } from './player';
import { BEDS, type Bed, type Hit } from './synth';

export interface FilmSounds {
  hits: readonly { at: number; hit: Hit; level?: number }[];
  beds: (t: number) => Partial<Record<Bed, number>>;
}

/** Cues the story passed on its way from `a` to `b` (forwards only; a jump plays nothing). */
export const passed = (s: FilmSounds, a: number, b: number) =>
  s.hits.filter((h) => h.at > a && h.at <= b);

/** These go on while the picture stands still; everything else is movement and stops with it. */
const AMBIENT: readonly Bed[] = ['flame', 'boil'];

/** The background at story time `t`; softer, and only what goes on by itself, in a still picture. */
export function background(s: FilmSounds | null, t: number, moving: boolean): void {
  const now = s?.beds(t) ?? {};
  for (const b of BEDS) bed(b, (now[b] ?? 0) * (moving ? 1 : AMBIENT.includes(b) ? 0.4 : 0));
}

export function follow(s: FilmSounds, from: number, to: number, moving: boolean): void {
  for (const h of passed(s, from, to)) hit(h.hit, h.level);
  background(s, to, moving);
}
