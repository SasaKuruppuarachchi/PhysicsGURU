/** The words over and under the two samples of src/apparatus/FilmHeat.tsx: ids `<id>-0` … `-3`. */
import type { ReactNode } from 'react';
import { pairPoint } from '../apparatus/FilmHeat';
import type { StudyTag } from '../engine/study';

export const pairIds = (id: string) => [0, 1, 2, 3].map((i) => `${id}-${i}`);

/** `a`, `b`: what each sample is; `qa`, `qb`: the heat it gets. */
export const pairTags = (
  id: string,
  a: ReactNode,
  b: ReactNode,
  qa: ReactNode,
  qb: ReactNode,
): StudyTag[] =>
  [a, b, qa, qb].map((node, i) => ({
    id: `${id}-${i}`,
    cls: i < 2 ? 'tag same' : 'tag hot',
    node,
    at: () => pairPoint(i % 2 ? 1 : -1, i < 2 ? 1 : -1),
    off: () => [0, i < 2 ? 0.008 : -0.008],
  }));
