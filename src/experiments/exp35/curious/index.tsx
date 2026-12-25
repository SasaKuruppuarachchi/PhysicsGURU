/** "Still curious?" for Experiment 35 (src/engine/curious.ts, D94). Links checked 2026-12-26. */
import { lazy } from 'react';
import type { Curious } from '../../../engine/curious';
import { CHANGE_IDS } from '../../../sim/whatIf35';
import { useExpT } from '../i18n';
import { Lemon, ColdChip, Heart, Roof } from './art';
import { MetalPairs } from './MetalPairs';

const curious: Curious = {
  id: 'exp35',
  prefix: 'curious',
  useExpT,
  Hero: Lemon,
  around: [
    { id: 'volt', Art: ColdChip },
    { id: 'heart', Art: Heart },
    { id: 'roof', Art: Roof },
  ],
  whatIf: { ids: CHANGE_IDS, Lab: lazy(() => import('./WhatIf')) },
  home: { steps: 5 },
  watch: [
    {
      id: 'lemons',
      kind: 'video',
      title: "How we made the world's biggest lemon battery",
      site: 'The Royal Institution',
      url: 'https://www.youtube.com/watch?v=UPhsN8sF9Kw',
      lang: 'en',
      minutes: 2,
      depth: 1,
    },
    {
      id: 'maglab',
      kind: 'play',
      title: 'Daniell Cell',
      site: 'National High Magnetic Field Laboratory',
      url: 'https://nationalmaglab.org/magnet-academy/watch-play/interactive-tutorials/daniell-cell/',
      lang: 'en',
      depth: 2,
    },
    {
      id: 'olabs',
      kind: 'video',
      title: 'Potentiometer: Comparison of EMF',
      site: 'OLabs, Amrita University',
      url: 'https://www.youtube.com/watch?v=GvogWA3-W1w',
      lang: 'en',
      minutes: 5,
      depth: 2,
    },
  ],
  read: [
    {
      id: 'lemonR',
      kind: 'read',
      title: 'Voltage of a lemon cell',
      site: 'Inter-University Accelerator Centre, India',
      url: 'https://iuac.res.in/phoenix/expeyes17/schoolMenu/2.15.html',
      lang: 'en',
      depth: 2,
    },
    {
      id: 'volt',
      kind: 'read',
      title: 'History of NIST Quantum Voltage Standards: 1970s',
      site: 'NIST',
      url: 'https://www.nist.gov/pml/history-nist-quantum-voltage-standards/1970s-history-nist-quantum-voltage-standards',
      lang: 'en',
      depth: 3,
    },
  ],
  Deep: MetalPairs,
  deep: [
    {
      id: 'table',
      kind: 'read',
      title: 'Table of Standard Electrode Potentials',
      site: 'HyperPhysics, Georgia State University',
      url: 'https://hyperphysics.gsu.edu/hbase/Tables/electpot.html',
      lang: 'en',
      depth: 4,
    },
    {
      id: 'oneVolt',
      kind: 'paper',
      title: 'A Practical Josephson Voltage Standard at One Volt',
      site: 'NIST',
      url: 'https://nvlpubs.nist.gov/nistpubs/sp958-lide/html/315-318.html',
      lang: 'en',
      depth: 5,
    },
  ],
  unknown: [
    {
      id: 'baghdad',
      kind: 'read',
      title:
        '“Baghdad Battery” Was Capable Of Producing More Power Than We Thought, Controversial Study Suggests',
      site: 'IFLScience, 2026',
      url: 'https://www.iflscience.com/infamous-baghdad-battery-was-capable-of-producing-more-power-than-we-thought-controversial-study-suggests-82364',
      lang: 'en',
      depth: 2,
    },
  ],
};
export default curious;
