import { createVivaStage, vivaIds as sharedVivaIds } from '../../../engine/viva';
import { useGame } from '../game';
import { useRun } from '../run';
import { CONFIG, VIVA } from '../content';

const viva = createVivaStage({
  questions: VIVA,
  count: CONFIG.vivaCount,
  store: useGame,
  seed: () => useRun.getState().seed,
  camera: 'calorimeter',
});

/** Deterministic choice of questions for a seed. */
export function vivaIds(seed: number, n = CONFIG.vivaCount): string[] {
  return sharedVivaIds(VIVA, seed, n);
}

export const answer = viva.answer;
export const vivaStage = viva.stage;
