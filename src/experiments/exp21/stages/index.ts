import type { StageModule } from '../../../engine/stages';
import { createVivaStage } from '../../../engine/viva';
import type { StageId } from '../content';
import { CONFIG, VIVA_I, VIVA_II } from '../content';
import { useGame } from '../game';
import { useRun } from '../run';
import { setupStage } from './s1Setup';
import { countStage } from './sCount';
import { collimatorStage, eyepieceStage, telescopeStage } from './sAdjust';
import { levelStage } from './sLevel';
import { mindevStage } from './sMinDev';
import { readPStage, readQStage } from './sRead';
import { calcStage } from './sCalc';
import { resultsStage } from './sResults';

const vivaOf = (questions: typeof VIVA_I) =>
  createVivaStage({
    questions,
    count: CONFIG.vivaCount,
    store: useGame,
    seed: () => useRun.getState().seed,
    camera: 'overview',
  });

export const vivaI = vivaOf(VIVA_I);
export const vivaII = vivaOf(VIVA_II);

const COMMON = {
  setup: setupStage,
  eyepiece: eyepieceStage,
  telescope: telescopeStage,
  collimator: collimatorStage,
  readQ: readQStage,
  readP: readPStage,
  calc: calcStage,
  results: resultsStage,
  count: countStage,
  level: levelStage,
  mindev: mindevStage,
};

export const STAGES: Record<StageId, StageModule> = { ...COMMON, viva: vivaI.stage };
export const STAGES_II: Record<StageId, StageModule> = { ...COMMON, viva: vivaII.stage };
