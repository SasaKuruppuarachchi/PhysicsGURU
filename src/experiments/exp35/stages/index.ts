import type { StageModule } from '../../../engine/stages';
import { createVivaStage } from '../../../engine/viva';
import type { StageId } from '../content';
import { CONFIG, VIVA } from '../content';
import { useGame } from '../game';
import { useRun } from '../run';
import { setupStage } from './s1Setup';
import { rewireStage, wireStage } from './sWire';
import { balanceStage } from './sBalance';
import { ratiosStage } from './sRatios';
import { powerStage } from './sPower';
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

export const STAGES: Record<StageId, StageModule> = {
  setup: setupStage,
  wire: wireStage,
  balance: balanceStage,
  rewire: rewireStage,
  ratios: ratiosStage,
  power: powerStage,
  graph: graphStage,
  calc: calcStage,
  viva: viva.stage,
  results: resultsStage,
};
