import type { StageModule } from '../../../engine/stages';
import { createVivaStage } from '../../../engine/viva';
import type { StageId } from '../content';
import { CONFIG, VIVA } from '../content';
import { useGame } from '../game';
import { useRun } from '../run';
import { setupStage } from './s1Setup';
import { makeWeighStage } from './weigh';
import { makeRoomStage } from './sRoom';
import { makeCoolStage } from './sCool';
import { graphStage } from './sGraph';
import { calcStage } from './sCalc';
import { resultsStage } from './sResults';

export const viva = createVivaStage({
  questions: VIVA,
  count: CONFIG.vivaCount,
  store: useGame,
  seed: () => useRun.getState().seed,
  camera: 'calorimeter',
});

export const STAGES: Record<StageId, StageModule> = {
  setup: setupStage,
  m: makeWeighStage('m'),
  room1: makeRoomStage('room1'),
  water: makeCoolStage('water'),
  m1: makeWeighStage('m1'),
  liquid: makeCoolStage('liquid'),
  m2: makeWeighStage('m2'),
  room2: makeRoomStage('room2'),
  graph: graphStage,
  calc: calcStage,
  viva: viva.stage,
  results: resultsStage,
};
