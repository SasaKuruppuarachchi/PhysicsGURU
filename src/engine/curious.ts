/**
 * "Still curious?" (D94): one page per practical that goes from the street to the edge of what is
 * known, deeper with every section. Reached from the end of the detailed theory film, from the
 * results and from the list of films; the page is src/ui/CuriousView.tsx. The words are
 * `curious.*` in the practical's own bundle; the names of the sections are in src/i18n, and the words
 * every "What if…?" shares are in src/i18n/lab.
 *
 * Links open outside the app and only when the student taps them: nothing is loaded from another
 * site and no video is built in (it would bring its trackers). `node scripts/check-links.mjs`
 * finds the ones that no longer open.
 */
import type { ComponentType } from 'react';
import type { ExpTranslator } from './lab';

export interface CuriousLink {
  /** its reason is `curious.link.<id>` */
  id: string;
  kind: 'video' | 'play' | 'read' | 'paper';
  /** the resource's own name, in its own language */
  title: string;
  site: string;
  url: string;
  lang: 'en' | 'si';
  minutes?: number;
  /** 1 = anybody … 5 = a scientist's own paper */
  depth: 1 | 2 | 3 | 4 | 5;
}

export interface Curious {
  id: string;
  /** 'curious', or 'curious.i' / 'curious.ii' where two practicals share a bundle */
  prefix: string;
  useExpT: () => ExpTranslator['t'];
  /** the picture of the puzzle (`curious.puzzle`, `curious.answer`) */
  Hero: ComponentType;
  /** cards: `curious.around.<id>.q` and `.a` */
  around: readonly { id: string; Art: ComponentType }[];
  /** one-change tests in the practical's own 3D bench: `curious.if.<id>` */
  whatIf: {
    ids: readonly string[];
    /** lazy: it brings three.js */
    Lab: ComponentType<WhatIfProps>;
  };
  /** `curious.home.1` … */
  home: { steps: number };
  watch: readonly CuriousLink[];
  read: readonly CuriousLink[];
  /** something to discover before the links of "Go deep" */
  Deep?: ComponentType;
  deep: readonly CuriousLink[];
  unknown: readonly CuriousLink[];
}

export interface WhatIfProps {
  id: string;
  onClose: () => void;
  /** the test was seen to its end */
  onSeen: (id: string) => void;
  /** the next one; none when all are done */
  onNext?: () => void;
}

type Load = () => Promise<{ default: Curious }>;

/**
 * Every practical with a page, found by its file: `<exp>/curious/index.tsx`, or `i.tsx` and `ii.tsx`
 * where two practicals share a bench (exp21 → exp21i, exp21ii).
 */
export const CURIOUS: Readonly<Record<string, Load>> = Object.fromEntries(
  Object.entries(
    import.meta.glob<{ default: Curious }>('../experiments/*/curious/{index,i,ii}.tsx'),
  ).map(([file, load]) => {
    const [, exp, part] = /experiments\/(\w+)\/curious\/(\w+)\.tsx$/.exec(file)!;
    return [exp! + (part === 'index' ? '' : part!), load as Load];
  }),
);

/** The puzzle's text, where only the practical is known: at the end of its film, on its results. */
export const curiousKey = (id: string): string => {
  const part = /^exp\d+(ii?)$/.exec(id)?.[1];
  return part ? `curious.${part}.puzzle` : 'curious.puzzle';
};
