import type { StageModule } from '../../../engine/stages';
import { createVivaStage } from '../../../engine/viva';
import type { StageId } from '../content';
import { CONFIG, VIVA } from '../content';
import { useGame } from '../game';
import { useRun } from '../run';
import { setupStage } from './s1Setup';
import { roughStage } from './sRough';
import { realStage, virtualStage } from './sImage';
import { tableStage } from './sTable';
import { graphStage } from './sGraph';
import { calcStage } from './sCalc';
import { resultsStage } from './sResults';

export const viva = createVivaStage({
  questions: VIVA,
  count: CONFIG.vivaCount,
  store: useGame,
  seed: () => useRun.getState().seed,
  camera: 'overview',
});

/** 22(ii): the concave lens has no rough focal length from a far window */
export const vivaII = createVivaStage({
  questions: VIVA.filter((q) => q.id !== 'rough' && q.id !== 'lamp'),
  count: CONFIG.vivaCount,
  store: useGame,
  seed: () => useRun.getState().seed,
  camera: 'overview',
});

export const STAGES: Record<StageId, StageModule> = {
  setup: setupStage,
  rough: roughStage,
  real: realStage,
  virtual: virtualStage,
  table: tableStage,
  graph: graphStage,
  calc: calcStage,
  viva: viva.stage,
  results: resultsStage,
};

export const STAGES_II: Record<StageId, StageModule> = { ...STAGES, viva: vivaII.stage };
