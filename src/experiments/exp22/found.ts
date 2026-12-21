/**
 * Whether the image of the open step has been found (its distances read): the bench may then show
 * where it is. Kept apart from the stages, so that the scene can ask without importing panels.
 */
import type { Exp22Trial } from '../../storage/attempt';
import { doneOf, useGame } from './game';

type Kind = Exp22Trial['kind'];

/** readings of this kind finished when the stage was entered */
const startedWith: Record<Kind, number> = { real: 0, virtual: 0 };

export function enterImage(kind: Kind): void {
  startedWith[kind] = doneOf(kind).length;
}

export function startedCount(kind: Kind): number {
  return startedWith[kind];
}

export function imageFound(kind: Kind, g = useGame.getState()): boolean {
  return doneOf(kind, g).length > startedWith[kind];
}
