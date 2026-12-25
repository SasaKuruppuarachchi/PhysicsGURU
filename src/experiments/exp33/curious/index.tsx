/** "Still curious?" for Experiment 33 (src/engine/curious.ts, D94). Links checked 2026-12-26. */
import { lazy } from 'react';
import type { Curious } from '../../../engine/curious';
import { CHANGE_IDS } from '../../../sim/whatIf33';
import { useExpT } from '../i18n';
import { Cable, Lorry, Pulse, Scale } from './art';
import { BestPlace } from './BestPlace';

const curious: Curious = {
  id: 'exp33',
  prefix: 'curious',
  useExpT,
  Hero: Scale,
  around: [
    { id: 'cable', Art: Cable },
    { id: 'lorry', Art: Lorry },
    { id: 'pulse', Art: Pulse },
  ],
  whatIf: { ids: CHANGE_IDS, Lab: lazy(() => import('./WhatIf')) },
  home: { steps: 5 },
  watch: [
    {
      id: 'heaviest',
      kind: 'video',
      title: 'World’s Heaviest Weight',
      site: 'Veritasium',
      url: 'https://www.youtube.com/watch?v=_k9egfWvb7Y',
      lang: 'en',
      minutes: 6,
      depth: 1,
    },
    {
      id: 'scale',
      kind: 'video',
      title: 'How a digital bathroom scale works - strain gauges!',
      site: 'Ben Finio',
      url: 'https://www.youtube.com/watch?v=ayNsJ8HjVmA',
      lang: 'en',
      minutes: 7,
      depth: 2,
    },
    {
      id: 'balance',
      kind: 'play',
      title: 'Wheatstone Bridge',
      site: 'MagLab, U.S. National High Magnetic Field Laboratory',
      url: 'https://nationalmaglab.org/magnet-academy/watch-play/interactive-tutorials/wheatstone-bridge/',
      lang: 'en',
      depth: 2,
    },
  ],
  read: [
    {
      id: 'christie',
      kind: 'read',
      title: 'Wheatstone Bridge – 1843',
      site: 'MagLab, U.S. National High Magnetic Field Laboratory',
      url: 'https://nationalmaglab.org/magnet-academy/history-of-electricity-magnetism/museum/wheatstone-bridge-1843/',
      lang: 'en',
      depth: 2,
    },
    {
      id: 'loadCell',
      kind: 'read',
      title: 'Getting Started with Load Cells',
      site: 'SparkFun',
      url: 'https://learn.sparkfun.com/tutorials/getting-started-with-load-cells/all',
      lang: 'en',
      depth: 3,
    },
  ],
  Deep: BestPlace,
  deep: [
    {
      id: 'standard',
      kind: 'read',
      title: 'The New Standard for Resistance Standards?',
      site: 'NIST, 2017',
      url: 'https://www.nist.gov/news-events/news/2017/05/new-standard-resistance-standards',
      lang: 'en',
      depth: 4,
    },
  ],
  unknown: [
    {
      id: 'magic',
      kind: 'read',
      title: 'The Magic Number of Physics — and a New Clue to Its Origin',
      site: 'University of Hamburg, 2026',
      url: 'https://www.qu.uni-hamburg.de/activities/news/2026/07-16-feinstrukturkonstante.html',
      lang: 'en',
      depth: 4,
    },
  ],
};
export default curious;
