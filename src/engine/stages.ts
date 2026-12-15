/**
 * Generic stage machine pieces shared by every experiment. An experiment provides an ordered list
 * of stage modules; the engine tracks the current stage, entry snapshots (practice-mode
 * "restart this step") and hint usage. Stage modules own their panel UI and ideal auto-fill.
 */
import type { ComponentType } from 'react';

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
  /** true when the student may press "Next" */
  useCanAdvance: () => boolean;
  /** extra checks before leaving (may ask for confirmation in practice mode); return false to stay */
  beforeNext?: (confirm: (key: string) => Promise<boolean>) => Promise<boolean>;
  Panel: ComponentType;
  /** HTML drawn over the 3D area beside the panel (graph, notebook); the 3D view then pauses */
  Overlay?: ComponentType;
  /** the Panel fills the whole screen (results) and the 3D view pauses */
  fullScreen?: boolean;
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
