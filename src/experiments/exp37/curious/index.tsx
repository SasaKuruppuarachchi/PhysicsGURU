/** "Still curious?" for Experiment 37 (src/engine/curious.ts, D94). Links checked 2026-12-26. */
import { lazy } from 'react';
import type { Curious } from '../../../engine/curious';
import { CHANGE_IDS } from '../../../sim/whatIf37';
import { useExpT } from '../i18n';
import { Phone, CarLamps, ColdTorch, Kitchen } from './art';
import { BestLoad } from './BestLoad';

const curious: Curious = {
  id: 'exp37',
  prefix: 'curious',
  useExpT,
  Hero: Phone,
  around: [
    { id: 'car', Art: CarLamps },
    { id: 'cold', Art: ColdTorch },
    { id: 'house', Art: Kitchen },
  ],
  whatIf: { ids: CHANGE_IDS, Lab: lazy(() => import('./WhatIf')) },
  home: { steps: 4 },
  watch: [
    {
      id: 'teded',
      kind: 'video',
      title: 'Why your phone battery gets worse over time',
      site: 'TED-Ed',
      url: 'https://www.youtube.com/watch?v=vc8UBSp1tz0',
      lang: 'en',
      minutes: 5,
      depth: 1,
    },
    {
      id: 'caltech',
      kind: 'video',
      title: 'Demo 11402: Internal Resistance',
      site: "Caltech's Feynman Lecture Hall",
      url: 'https://www.youtube.com/watch?v=MUrPN0Y6uFU',
      lang: 'en',
      minutes: 4,
      depth: 2,
    },
  ],
  read: [
    {
      id: 'apple',
      kind: 'read',
      title: 'iPhone battery and performance',
      site: 'Apple',
      url: 'https://support.apple.com/en-us/101575',
      lang: 'en',
      depth: 2,
    },
    {
      id: 'openstax',
      kind: 'read',
      title: 'Electromotive Force',
      site: 'OpenStax',
      url: 'https://openstax.org/books/university-physics-volume-2/pages/10-1-electromotive-force',
      lang: 'en',
      depth: 3,
    },
  ],
  Deep: BestLoad,
  deep: [
    {
      id: 'power',
      kind: 'play',
      title: 'Power Transfer to a Resistive Load',
      site: 'HyperPhysics, Georgia State University',
      url: 'https://hyperphysics.gsu.edu/hbase/electric/powtran.html',
      lang: 'en',
      depth: 4,
    },
  ],
  unknown: [
    {
      id: 'layer',
      kind: 'paper',
      title:
        'Direct optical observation of solid electrolyte interphase formation dynamics in lithium-ion batteries',
      site: 'PNAS, 2026',
      url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12974468/',
      lang: 'en',
      depth: 5,
    },
  ],
};
export default curious;
