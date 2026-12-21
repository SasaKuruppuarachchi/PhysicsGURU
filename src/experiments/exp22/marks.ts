/** Which two index marks each distance is read between, and where they stand on the rule. */
import type { ReadQ } from './game';
import { useRun } from './run';

export type MarkItem = 'lens' | 'object' | 'search' | 'mirror' | 'pinB' | 'card';

export const PAIRS: Record<ReadQ, [MarkItem, MarkItem]> = {
  rough: ['card', 'lens'],
  u: ['lens', 'object'],
  v: ['search', 'lens'],
  x: ['mirror', 'lens'],
  y: ['pinB', 'mirror'],
};

export function markOf(item: MarkItem): number | null {
  const run = useRun.getState();
  return item === 'card' ? run.card : run.bench.state[item];
}
