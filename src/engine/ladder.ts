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
   * why it is not right now, when that is not a new try: the same answer again, or an earlier
   * step has changed under it
   */
  note: 'same' | 'stale' | null;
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

/** All three hints were not enough. */
export const canUnlock = (h: StepHelp): boolean => !h.ok && !h.unlocked && h.tries > HINTS;

export function stepMark(h: StepHelp | undefined, freePass = false): number {
  if (!h?.ok) return 0;
  if (h.unlocked) return freePass && h.unlocked === 'pass' ? 1 : 0;
  return worth(h.tries);
}

/** The help after "Check": only a new wrong answer counts as a try. */
export function afterCheck(
  help: HelpMap,
  steps: readonly string[],
  entered: Readonly<Record<string, number | undefined>>,
  ok: Readonly<Record<string, boolean>>,
): HelpMap {
  const out: HelpMap = {};
  for (const id of steps) {
    const old = help[id] ?? { tries: 0, last: null, ok: false, note: null };
    const v = entered[id];
    if (v === undefined) {
      out[id] = old;
    } else if (ok[id]) {
      out[id] = { ...old, last: v, ok: true, note: null };
    } else if (v === old.last) {
      const stale = old.ok || old.note === 'stale';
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
