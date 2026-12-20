import type { StageModule } from '../../../engine/stages';
import { createVivaStage } from '../../../engine/viva';
import type { StageId } from '../content';
import { CONFIG, VIVA } from '../content';
import { useGame } from '../game';
import { useRun } from '../run';
import { setupStage } from './s1Setup';
import { roomStage } from './sRoom';
import { m1Stage } from './weigh';
import { waterStage } from './sWater';
import { coolStage } from './sCool';
import { theta1Stage } from './sTheta1';
import { steamStage } from './sSteam';
import { theta2Stage } from './sTheta2';
import { m3Stage } from './sM3';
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
  room: roomStage,
  m1: m1Stage,
  m2: waterStage,
  cool: coolStage,
  theta1: theta1Stage,
  steam: steamStage,
  theta2: theta2Stage,
  m3: m3Stage,
  calc: calcStage,
  viva: viva.stage,
  results: resultsStage,
};
