/**
 * The part of an attempt's state that every experiment has: current stage, mode, hints,
 * restarts, the panel's feedback line and yes/no question, and the per-stage snapshots behind
 * "restart this step" and "redo from step N". An experiment's game store spreads
 * `sessionDefaults()` into its own state, so one zustand store holds both parts.
 */
import type { StoreApi } from 'zustand';
import type { Mode } from '../app/settings';

export interface Feedback {
  key: string;
  tone: 'ok' | 'warn';
  vars?: Record<string, string | number>;
}

/** A yes/no question in the panel. `scope: 'common'` = the key is in the app-wide bundle. */
export interface Confirm {
  key: string;
  scope?: 'common';
  resolve: (yes: boolean) => void;
}

export interface SessionState<S extends string, Snap> {
  stage: S;
  mode: Mode;
  startedAt: string;
  hintsUsed: number;
  restarts: number;
  hintOpen: boolean;
  feedback: Feedback | null;
  confirm: Confirm | null;
  /** the snapshot of the current stage (restart this step) */
  snapshot: Snap | null;
  /** the state on entering each stage this attempt (practice: redo from an earlier step) */
  snapshots: Partial<Record<S, Snap>>;
}

export type SessionStore<S extends string, Snap> = StoreApi<SessionState<S, Snap>>;

export function sessionDefaults<S extends string, Snap>(first: S): SessionState<S, Snap> {
  return {
    stage: first,
    mode: 'practice',
    startedAt: new Date().toISOString(),
    hintsUsed: 0,
    restarts: 0,
    hintOpen: false,
    feedback: null,
    confirm: null,
    snapshot: null,
    snapshots: {},
  };
}

/** Ask a yes/no question in the stage panel; resolves when the student answers. */
export function askConfirmIn<S extends string, Snap>(
  store: SessionStore<S, Snap>,
  key: string,
  scope?: 'common',
): Promise<boolean> {
  return new Promise((resolve) => store.setState({ confirm: { key, scope, resolve } }));
}
