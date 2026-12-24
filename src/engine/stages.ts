/**
 * Generic stage machine pieces shared by every experiment. An experiment provides an ordered list
 * of stage modules; the engine tracks the current stage, entry snapshots (practice-mode
 * "restart this step") and hint usage. Stage modules own their panel UI and ideal auto-fill.
 */
import type { ComponentType } from 'react';
import type { Vars } from '../i18n/translator';
import type { ReviewLine } from './review';

/** an i18n key (experiment bundle), with optional interpolation values; null = nothing */
export type Waiting = null | string | { key: string; vars?: Record<string, string | number> };

export interface StageModule<Id extends string = string> {
  id: Id;
  /** camera preset to move to on entry */
  camera: string;
  /** i18n keys (experiment bundle) */
  titleKey: string;
  instrKey: string;
  hintKey: string;
  /** called once when the stage becomes current */
  enter?: () => void;
  /** ?debug=1 and tests: perform the ideal actions for this stage, synchronously */
  autoFill?: () => void;
  /**
   * Hook: what the stage still waits for before "Next" can be pressed, as an i18n key (with
   * optional vars) shown beside the disabled button, or null when Next may be pressed. A stage
   * can therefore never block Next without telling the student why (owner review, step 3).
   * Full-screen stages have no Next and return null.
   */
  useWaitingFor: () => Waiting;
  /** extra checks before leaving (may ask for confirmation in practice mode); return false to stay */
  beforeNext?: (confirm: (key: string) => Promise<boolean>) => Promise<boolean>;
  /** what was answered here and what is right, read by the results of an exam only (D86) */
  review?: (et: (key: string, vars?: Vars) => string) => ReviewLine[];
  Panel: ComponentType;
  /** HTML drawn over the 3D area beside the panel (graph, notebook); the 3D view then pauses */
  Overlay?: ComponentType;
  /** the Panel fills the whole screen (results) and the 3D view pauses */
  fullScreen?: boolean;
  /** portrait: open the sheet half way on entry (many controls), unless the student chose a size */
  sheet?: 'mid';
}

export interface StageProgress<Id extends string> {
  index: number;
  ids: readonly Id[];
}

export function stageIndex<Id extends string>(ids: readonly Id[], id: Id): number {
  const i = ids.indexOf(id);
  if (i < 0) throw new Error(`unknown stage ${id}`);
  return i;
}
