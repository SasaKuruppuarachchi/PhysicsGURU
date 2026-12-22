/**
 * Where a theory intro stands still so that its words can be read (D82): the film's own label
 * times say when text appears, and how much there is says for how long. Pure, so a test can hold
 * every film to it.
 */
import { isValidElement, type ReactNode } from 'react';
import type { LabelSpec } from './theory';

export interface Pause {
  /** story time, s: the words are all on screen */
  at: number;
  /** how long the picture stands still, s */
  hold: number;
}

/** words a second for a student who reads and thinks (easy silent reading is about 3–4) */
const RATE = 2;
/** shorter than this is no pause but a jerk */
const MIN = 0.8;
const MAX = 3;
/** the words stay while the picture moves on: this share of that time counts as reading time */
const MOVING = 0.6;
/** labels that come closer together than this are read in one pause, s */
const TOGETHER = 0.7;
/** no pause this close before the student's guess, which stops the film itself, s */
const BEFORE_GUESS = 0.4;

const count = (s: string) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

/** Words in a label made of elements; a symbol (a component of its own) counts as one. */
function inNode(n: ReactNode): number {
  if (typeof n === 'string' || typeof n === 'number') return count(String(n));
  if (Array.isArray(n)) return n.reduce<number>((a, x: ReactNode) => a + inNode(x), 0);
  if (!isValidElement<{ children?: ReactNode }>(n)) return 0;
  return typeof n.type === 'function' ? 1 : inNode(n.props.children);
}

/** Words to read; a relation takes at least as long as four. */
function amount(l: LabelSpec): number {
  const n = l.words ? count(l.words) : l.text ? count(l.text(l.from)) : inNode(l.node);
  return l.cls === 'eq' ? Math.max(4, n) : Math.max(1, n);
}

/** When everything of the label is on screen: a caption's words come in one after another. */
const shown = (l: LabelSpec): number =>
  l.from + (l.words ? 0.12 * (l.words.split(' ').length - 1) + 0.28 : 0.25);

export function pausesOf(
  labels: readonly LabelSpec[],
  duration: number,
  guessAt?: number,
): Pause[] {
  const list = labels
    .map((l) => ({ at: Math.min(shown(l), l.to - 0.3), until: l.to - 0.25, n: amount(l) }))
    .filter((x) => x.at < duration - 0.3)
    .sort((a, b) => a.at - b.at);
  const groups: { at: number; until: number; n: number }[] = [];
  for (const x of list) {
    const g = groups[groups.length - 1];
    // together only while the first words of the group are still there
    if (g && x.at - g.at < TOGETHER && x.at <= g.until) {
      g.at = x.at;
      g.until = Math.min(g.until, x.until);
      g.n += x.n;
    } else groups.push({ ...x });
  }
  return groups
    .filter((g) => guessAt === undefined || g.at < guessAt - BEFORE_GUESS || g.at > guessAt)
    .map((g) => ({
      at: g.at,
      hold: Math.min(MAX, g.n / RATE - MOVING * Math.max(0, g.until - g.at)),
    }))
    .filter((p) => p.hold >= MIN);
}
