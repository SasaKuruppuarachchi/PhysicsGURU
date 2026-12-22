/**
 * The detailed theory animations (D78), by practical. Each is a lazy chunk with three.js; the list
 * on the home side reads only this table. `minutes`: watching time without the questions, rounded
 * (held to the film by tests/unit/study.test.ts).
 */
import type { Study } from './study';

export interface StudyEntry {
  load: () => Promise<{ default: Study }>;
  parts: number;
  minutes: number;
}

export const STUDIES: Readonly<Record<string, StudyEntry>> = {
  exp21i: { load: () => import('../experiments/exp21/theory/study-i'), parts: 5, minutes: 3 },
  exp21ii: { load: () => import('../experiments/exp21/theory/study-ii'), parts: 5, minutes: 2 },
  exp22i: { load: () => import('../experiments/exp22/theory/study-i'), parts: 5, minutes: 3 },
  exp22ii: { load: () => import('../experiments/exp22/theory/study-ii'), parts: 5, minutes: 3 },
  exp25: { load: () => import('../experiments/exp25/theory/study'), parts: 6, minutes: 4 },
  exp26: { load: () => import('../experiments/exp26/theory/study'), parts: 6, minutes: 4 },
  exp27: { load: () => import('../experiments/exp27/theory/study'), parts: 6, minutes: 3 },
  exp28: { load: () => import('../experiments/exp28/theory/study'), parts: 6, minutes: 4 },
  exp29: { load: () => import('../experiments/exp29/theory/study'), parts: 6, minutes: 3 },
  exp30: { load: () => import('../experiments/exp30/theory/study'), parts: 5, minutes: 3 },
  exp31: { load: () => import('../experiments/exp31/theory/study'), parts: 6, minutes: 3 },
  exp32: { load: () => import('../experiments/exp32/theory/study'), parts: 6, minutes: 3 },
  exp33: { load: () => import('../experiments/exp33/theory/study'), parts: 5, minutes: 3 },
  exp34: { load: () => import('../experiments/exp34/theory/study'), parts: 5, minutes: 3 },
  exp35: { load: () => import('../experiments/exp35/theory/study'), parts: 6, minutes: 3 },
  exp37: { load: () => import('../experiments/exp37/theory/study'), parts: 5, minutes: 3 },
};
