/**
 * What the scene has to show now: the practical's own stage, or the picture that a "What if…?" test
 * asks for (D94), which never changes the stage.
 */
import { useLabView } from '../../../engine/labView';
import { imageFound } from '../found';
import { useGame } from '../game';
import { useRun } from '../run';

const test = () => useRun.getState().whatIf;

export const stageShown = () => test()?.show ?? useGame.getState().stage;
export const readingNow = () => (test() ? null : useGame.getState().reading);
/** rays and found images are drawn (not in the exam) */
export const practiceNow = () => !!test() || useGame.getState().mode === 'practice';
/** the image of this kind stands on the bench */
export const imageShown = (kind: 'real' | 'virtual') => test()?.image ?? imageFound(kind);
/** looking from close up: into the eye, or at the card */
export const lookingClose = () => test()?.eye ?? useLabView.getState().look === 'close';
