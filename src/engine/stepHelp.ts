/**
 * The hints after a wrong step (D87) for one practical: its `help.ts` says which steps it asks,
 * what is right and how the student's own numbers go into the relation; the rest is the same for
 * all. Practice only: an exam says nothing until it is over.
 */
import type { StoreApi } from 'zustand';
import {
  afterCheck,
  HELP_PARTS,
  pending,
  relationOpen,
  type HelpMap,
  type HelpPart,
} from './ladder';
import { roundedTooFar } from './rounding';
import { askConfirmIn, type Feedback, type SessionState } from './session';

export interface PartState {
  entered: Record<string, number>;
  checks: number;
  help?: HelpMap;
}

export interface PartSpec {
  /** the steps asked, in order */
  steps: () => readonly string[];
  /** the right value now, from the readings and the student's own earlier steps */
  want: (step: string) => number | null | undefined;
  /** as many figures as an unlocked answer is written with (it must pass the check) */
  round: (step: string, v: number) => number;
  /** the relation with the student's own numbers, not worked out: the third hint */
  numbers: (step: string) => string;
  /**
   * the earlier steps a step is worked from, where the check does not follow a slip in them
   * through: while one of them is wrong, this step is no new try
   */
  needs?: (step: string) => readonly string[];
  /** key of the first hint; `hint.<step>.1` when left out */
  nudge?: (step: string) => string;
  /** how an unlocked value is written in the message */
  show?: (v: number, step: string) => string | number;
  /** whole numbers and angles: there is no "rounded too far" */
  exact?: boolean;
}

type Session = SessionState<string, unknown>;

export function createHelp(cfg: {
  /** the practical's game store */
  session: { getState(): unknown; setState(p: never): void };
  parts: Partial<Record<HelpPart, PartSpec>>;
}) {
  const session = cfg.session as unknown as StoreApi<Session>;
  const get = () => session.getState();
  const spec = (part: HelpPart): PartSpec => cfg.parts[part]!;
  const state = (part: HelpPart, g: object = get()): PartState =>
    (g as unknown as Record<HelpPart, PartState>)[part];

  const on = (g: { mode: string } = get()): boolean => g.mode === 'practice';

  /** Every step right at the last check, and nothing changed since. */
  const filled = (part: HelpPart, g: object = get()): boolean => {
    const { help, entered } = state(part, g);
    return spec(part)
      .steps()
      .every((s) => help?.[s]?.ok && help[s].last === entered[s]);
  };

  /** The hints after "Check"; undefined in an exam. */
  const after = (part: HelpPart, ok: Record<string, boolean>): HelpMap | undefined => {
    const { help, entered } = state(part);
    if (!on()) return help;
    const p = spec(part);
    return afterCheck(help ?? {}, p.steps(), entered, ok, {
      needs: (s) => p.needs?.(s) ?? [],
      rounded: (s) =>
        !p.exact && entered[s] !== 0 && roundedTooFar(entered[s], p.want(s) ?? undefined),
    });
  };

  /** The panel's line after "Check": where to look in practice, nothing told in an exam. */
  const feedback = (right: boolean, allRight: string): Feedback =>
    !on()
      ? { key: 'help.examSaved', tone: 'ok' }
      : right
        ? { key: allRight, tone: 'ok' }
        : { key: 'help.look', tone: 'warn' };

  /** The stage's `beforeNext`: checks what was typed since, and asks when a step is still wrong. */
  const next = async (part: HelpPart, check: () => void): Promise<boolean> => {
    if (!on()) return true;
    const { help, entered } = state(part);
    if (pending(help, entered)) check();
    return filled(part) || askConfirmIn(session, 'help.stillWrong');
  };

  /** ✓ and ✗: only for what was checked, and not while the fault lies in an earlier step. */
  const marks = (part: HelpPart): Record<string, boolean | undefined> => {
    const { help, entered } = state(part);
    return Object.fromEntries(
      Object.entries(help ?? {}).map(([s, h]) => [
        s,
        h.last === entered[s] && h.note !== 'earlier' ? h.ok : undefined,
      ]),
    );
  };

  /** Asks first (once per step), then writes the right answer in; it is worth no marks. */
  const unlock = async (part: HelpPart, step: string, how: 'marks' | 'pass'): Promise<void> => {
    const again = state(part).help?.[step]?.unlocked;
    if (!again) {
      const key = how === 'pass' ? 'help.surePass' : 'help.sure';
      if (!(await askConfirmIn(session, key))) return;
    }
    const p = spec(part);
    const now = state(part);
    const old = now.help?.[step];
    const want = p.want(step);
    if (!old || old.ok || want === null || want === undefined) return;
    const v = p.round(step, want);
    session.setState({
      [part]: {
        ...now,
        entered: { ...now.entered, [step]: v },
        help: {
          ...now.help,
          [step]: { ...old, last: v, ok: true, note: null, unlocked: again ?? how },
        },
      },
      feedback: { key: 'help.unlocked', tone: 'ok', vars: { x: p.show?.(v, step) ?? v } },
    } as Partial<Session>);
  };

  /** The relation of a step may be read: always in an exam, else from its second hint on. */
  const open = (part: HelpPart, step: string): boolean =>
    !on() || relationOpen(state(part).help?.[step]);

  return {
    session,
    parts: HELP_PARTS.filter((p) => cfg.parts[p]),
    spec,
    state,
    on,
    filled,
    after,
    feedback,
    next,
    marks,
    unlock,
    open,
  };
}

export type Help = ReturnType<typeof createHelp>;
