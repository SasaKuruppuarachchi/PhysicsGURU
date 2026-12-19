import type { StageModule } from '../../../engine/stages';
import { createVivaStage } from '../../../engine/viva';
import type { StageId } from '../content';
import { CONFIG, VIVA } from '../content';
import { useGame } from '../game';
import { useRun } from '../run';
import { setupStage } from './s1Setup';
import { room1Stage, room2Stage } from './sRoom';
import { waterStage } from './sWater';
import { coolStage } from './sCool';
import { warmStage } from './sWarm';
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
  room1: room1Stage,
  water: waterStage,
  cool: coolStage,
  warm: warmStage,
  room2: room2Stage,
  calc: calcStage,
  viva: viva.stage,
  results: resultsStage,
};
