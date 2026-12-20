import type { StageModule } from '../../../engine/stages';
import { createVivaStage } from '../../../engine/viva';
import type { StageId } from '../content';
import { CONFIG, VIVA } from '../content';
import { useGame } from '../game';
import { useRun } from '../run';
import { setupStage } from './s1Setup';
import { DStage, dStage } from './sMeasure';
import { m1Stage, m2Stage } from './weigh';
import { collectStage, readStage, steadyStage, steamStage } from './sHeat';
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
  D: DStage,
  d: dStage,
  m1: m1Stage,
  steam: steamStage,
  steady: steadyStage,
  read: readStage,
  collect: collectStage,
  m2: m2Stage,
  calc: calcStage,
  viva: viva.stage,
  results: resultsStage,
};
