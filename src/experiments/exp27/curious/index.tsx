/** "Still curious?" for Experiment 27 (src/engine/curious.ts, D94). Links checked 2026-12-26. */
import { lazy } from 'react';
import type { Curious } from '../../../engine/curious';
import { CHANGE_IDS } from '../../../sim/whatIf27';
import { useExpT } from '../i18n';
import { Elephant, FanAir, Milk, Saucer } from './art';
import { SameShare } from './SameShare';

const curious: Curious = {
  id: 'exp27',
  prefix: 'curious',
  useExpT,
  Hero: Saucer,
  around: [
    { id: 'fan', Art: FanAir },
    { id: 'elephant', Art: Elephant },
    { id: 'milk', Art: Milk },
  ],
  whatIf: { ids: CHANGE_IDS, Lab: lazy(() => import('./WhatIf')) },
  home: { steps: 4 },
  watch: [
    {
      id: 'wind',
      kind: 'video',
      title: 'Why the wind makes you feel colder',
      site: 'Met Office',
      url: 'https://www.youtube.com/watch?v=KEAaXkRVCAo',
      lang: 'en',
      minutes: 7,
      depth: 1,
    },
    {
      id: 'skin',
      kind: 'video',
      title: 'See How Cracked Skin Helps Elephants Stay Cool',
      site: 'National Geographic',
      url: 'https://www.youtube.com/watch?v=cqIQ-LS-DmM',
      lang: 'en',
      minutes: 4,
      depth: 1,
    },
    {
      id: 'olabs',
      kind: 'video',
      title: "Newton's law of Cooling",
      site: 'OLabs, Amrita University',
      url: 'https://www.youtube.com/watch?v=XZ1qGFSPnS0',
      lang: 'en',
      minutes: 4,
      depth: 2,
    },
  ],
  read: [
    {
      id: 'coffee',
      kind: 'read',
      title: 'Cooling Coffee',
      site: 'HyperPhysics, Georgia State University',
      url: 'https://hyperphysics.gsu.edu/hbase/thermo/coocof.html',
      lang: 'en',
      depth: 2,
    },
    {
      id: 'windchill',
      kind: 'read',
      title: 'Wind Chill Questions',
      site: 'U.S. National Weather Service',
      url: 'https://www.weather.gov/safety/cold-faqs',
      lang: 'en',
      depth: 2,
    },
    {
      id: 'openstax',
      kind: 'read',
      title: 'Mechanisms of Heat Transfer',
      site: 'OpenStax',
      url: 'https://openstax.org/books/university-physics-volume-2/pages/1-6-mechanisms-of-heat-transfer',
      lang: 'en',
      depth: 3,
    },
  ],
  Deep: SameShare,
  deep: [
    {
      id: 'quanta',
      kind: 'read',
      title: 'Does Hot Water Freeze Faster Than Cold? Physicists Keep Asking.',
      site: 'Quanta Magazine, 2022',
      url: 'https://www.quantamagazine.org/does-hot-water-freeze-faster-than-cold-physicists-keep-asking-20220629/',
      lang: 'en',
      depth: 4,
    },
    {
      id: 'paper',
      kind: 'paper',
      title: 'Questioning the Mpemba effect: hot water does not cool more quickly than cold',
      site: 'Scientific Reports, 2016',
      url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5121640/',
      lang: 'en',
      depth: 5,
    },
  ],
  unknown: [
    {
      id: 'mpemba',
      kind: 'read',
      title: 'The ice cream that changed physics',
      site: 'NOVA, PBS',
      url: 'https://www.pbs.org/wgbh/nova/article/why-hot-water-freezes-faster/',
      lang: 'en',
      depth: 3,
    },
  ],
};
export default curious;
