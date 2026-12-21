/**
 * What the shared lab UI (stage panel, lab shell, debug panel) needs from an experiment, passed
 * once through React context: its stages, its session store, its flow and its translator.
 */
import { createContext, useContext, type ReactNode } from 'react';
import type { StageModule } from './stages';
import type { Flow } from './flow';
import type { SessionStore } from './session';
import type { Vars } from '../i18n/translator';

/** An experiment translator, accepted with its own key type (method syntax: bivariant). */
export interface ExpTranslator {
  t(key: string, vars?: Vars): string;
}

export interface LabBinding {
  /** registry id, e.g. 'exp26' (test ids: `<id>-screen`) */
  id: string;
  ids: readonly string[];
  stages: Readonly<Record<string, StageModule>>;
  session: SessionStore<string, unknown>;
  /** the experiment's run store (apparatus state and seed): attached to tester reports */
  run?: { getState(): unknown };
  flow: FlowMethods;
  /** hook: the experiment's translator for the current language */
  useExpT: () => ExpTranslator['t'];
  /**
   * Hook: while it returns something, the panel shows it instead of the stage body (exp26: the
   * number pad of a pending reading).
   */
  useInterrupt?: () => ReactNode;
  /** Hook: a short note after "Step n of m", e.g. "Trial 2 of 4" (translated), or null. */
  useStageNote?: () => string | null;
}

/** Flow, with method syntax so a Flow<'setup' | …> binds where Flow<string> is expected. */
export interface FlowMethods {
  nextStage(): Promise<void>;
  restartStage(): void;
  toggleHint(): void;
  startAttempt(seed?: number): void;
  skipTo(target: string): Promise<void>;
}

export function asFlowMethods<S extends string>(f: Flow<S>): FlowMethods {
  return f as unknown as FlowMethods;
}

/** Provided by <LabShell>. */
export const LabContext = createContext<LabBinding | null>(null);

export function useLab(): LabBinding {
  const b = useContext(LabContext);
  if (!b) throw new Error('useLab outside <LabProvider>');
  return b;
}
