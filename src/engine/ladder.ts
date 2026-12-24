/**
 * Help after a wrong answer in practice (D87): each new wrong try opens the next of three hints (a
 * nudge, the relation, the student's own numbers) and lowers what a right answer is worth. After
 * one more, the student may ask a teacher or unlock the answer, which is worth nothing. Pure logic;
 * the exam never uses it.
 */
export interface StepHelp {
  /** different wrong answers checked */
  tries: number;
  /** the answer at the last check, and whether it was right */
  last: number | null;
  ok: boolean;
  /**
   * why it is not right now, when that is not a new try: the same answer again; an earlier step has
   * changed under it; an earlier step it is worked from is still wrong; the right value rounded too
   * far
   */
  note: 'same' | 'stale' | 'earlier' | 'rounded' | null;
  /** unlocked: it costs the marks and XP, or with a free pass the marks only */
  unlocked?: 'marks' | 'pass';
}

export type HelpMap = Record<string, StepHelp>;

export const HINTS = 3;
/** what a right answer is worth after 0, 1, 2, 3 or more wrong tries */
const WORTH = [1, 0.8, 0.6, 0.4] as const;

export const worth = (tries: number): number => WORTH[Math.min(tries, HINTS)]!;

/** 1 … 3: the hint to show; 0 before the first wrong try. */
export const hintAt = (h: StepHelp): number => Math.min(h.tries, HINTS);

/** All three hints were not enough, or it was unlocked before (the step was started again). */
export const canUnlock = (h: StepHelp): boolean => !h.ok && (!!h.unlocked || h.tries > HINTS);

/** From the second hint on the relation is told; a right step may show it too. */
export const relationOpen = (h: StepHelp | undefined): boolean => !!h && (h.ok || h.tries >= 2);

export function stepMark(h: StepHelp | undefined, freePass = false): number {
  if (!h?.ok) return 0;
  if (h.unlocked) return freePass && h.unlocked === 'pass' ? 1 : 0;
  return worth(h.tries);
}

/**
 * The share of the calculation's marks, over every step that was asked; null where the hints were
 * not used (an exam, an old record): there the first check counts.
 */
export function ladderScore(
  parts: readonly (HelpMap | undefined)[],
  freePass = false,
): number | null {
  const steps = parts.flatMap((h) => Object.values(h ?? {}));
  if (steps.length === 0) return null;
  return steps.reduce((a, h) => a + stepMark(h, freePass), 0) / steps.length;
}

/** The help after "Check": only a new wrong answer that is the step's own fault counts as a try. */
export function afterCheck(
  help: HelpMap,
  steps: readonly string[],
  entered: Readonly<Record<string, number | undefined>>,
  ok: Readonly<Record<string, boolean>>,
  why: {
    /** the earlier steps this one is worked from, where a slip there makes it wrong as well */
    needs?: (id: string) => readonly string[];
    rounded?: (id: string) => boolean;
  } = {},
): HelpMap {
  const out: HelpMap = {};
  for (const id of steps) {
    const old = help[id] ?? { tries: 0, last: null, ok: false, note: null };
    const v = entered[id];
    if (v === undefined) {
      out[id] = old;
    } else if (ok[id]) {
      out[id] = { ...old, last: v, ok: true, note: null };
    } else if (why.needs?.(id).some((n) => !ok[n])) {
      out[id] = { ...old, last: v, ok: false, note: 'earlier' };
    } else if (why.rounded?.(id)) {
      out[id] = { ...old, last: v, ok: false, note: 'rounded' };
    } else if (v === old.last) {
      const stale = old.ok || old.note === 'stale' || old.note === 'earlier';
      out[id] = { ...old, ok: false, note: stale ? 'stale' : 'same' };
    } else {
      out[id] = { ...old, last: v, ok: false, note: null, tries: old.tries + 1 };
    }
  }
  return out;
}

/** An answer was changed and not checked yet: nothing may say whether it is right. */
export function pending(
  help: HelpMap | undefined,
  entered: Readonly<Record<string, number | undefined>>,
): boolean {
  return Object.entries(entered).some(([id, v]) => v !== undefined && help?.[id]?.last !== v);
}

export const passesIn = (help: HelpMap | undefined): number =>
  Object.values(help ?? {}).filter((h) => h.unlocked === 'pass').length;

/** The parts of an attempt that may have hints, in the order they are met. */
export const HELP_PARTS = ['count', 'table', 'ratios', 'calc'] as const;
export type HelpPart = (typeof HELP_PARTS)[number];

const helpIn = (g: object, part: HelpPart) =>
  (g as Partial<Record<HelpPart, { help?: HelpMap }>>)[part]?.help;

/** The help of every part of an attempt (a game state or a record). */
export const helpOf = (g: object): (HelpMap | undefined)[] => HELP_PARTS.map((p) => helpIn(g, p));

/** The attempt record's `passesUsed`, left out when there were none. */
export function passesField(g: object): { passesUsed?: number } {
  const n = helpOf(g).reduce((a, h) => a + passesIn(h), 0);
  return n ? { passesUsed: n } : {};
}

/**
 * The wrong tries of `before`, put back into the state restored from a snapshot: starting a step
 * again does not win back its marks (D87).
 */
export function keepHelp(before: object, now: object): Record<string, object> {
  const out: Record<string, object> = {};
  for (const p of HELP_PARTS) {
    const help = helpIn(before, p);
    const part = (now as Partial<Record<HelpPart, object>>)[p];
    if (help && part) out[p] = { ...part, help };
  }
  return out;
}
