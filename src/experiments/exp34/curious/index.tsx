/** "Still curious?" for Experiment 34 (src/engine/curious.ts, D94). Links checked 2026-12-26. */
import { lazy } from 'react';
import type { Curious } from '../../../engine/curious';
import { CHANGE_IDS } from '../../../sim/whatIf34';
import { useExpT } from '../i18n';
import { AirWire, Bulb, Scanner, WireThermometer } from './art';
import { ZeroLine } from './ZeroLine';

const curious: Curious = {
  id: 'exp34',
  prefix: 'curious',
  useExpT,
  Hero: Bulb,
  around: [
    { id: 'platinum', Art: WireThermometer },
    { id: 'air', Art: AirWire },
    { id: 'scanner', Art: Scanner },
  ],
  whatIf: { ids: CHANGE_IDS, Lab: lazy(() => import('./WhatIf')) },
  home: { steps: 5 },
  watch: [
    {
      id: 'demo',
      kind: 'video',
      title: 'A Simple Demonstration of Superconductivity',
      site: 'The Royal Institution',
      url: 'https://www.youtube.com/watch?v=l6Sw7yWpQEA',
      lang: 'en',
      minutes: 2,
      depth: 1,
    },
    {
      id: 'filament',
      kind: 'video',
      title: 'Light bulb filament',
      site: 'engineerguy',
      url: 'https://www.youtube.com/watch?v=DIGqBb3iZPo',
      lang: 'en',
      minutes: 4,
      depth: 1,
    },
    {
      id: 'heat',
      kind: 'play',
      title: 'Heat Resistance',
      site: 'MagLab, U.S. National High Magnetic Field Laboratory',
      url: 'https://nationalmaglab.org/magnet-academy/watch-play/interactive-tutorials/heat-resistance/',
      lang: 'en',
      depth: 2,
    },
  ],
  read: [
    {
      id: 'bulbs',
      kind: 'read',
      title: 'How to make light bulbs last longer?',
      site: 'Hong Kong Observatory',
      url: 'https://www.hko.gov.hk/en/education/edu06nature/ele_bulb.htm',
      lang: 'en',
      depth: 2,
    },
    {
      id: 'prt',
      kind: 'read',
      title: 'Platinum Resistance Thermometers (PRTs)',
      site: 'NIST',
      url: 'https://www.nist.gov/pml/sensor-science/thermodynamic-metrology/mercury-thermometer-alternatives/mercury-thermometer-1',
      lang: 'en',
      depth: 3,
    },
    {
      id: 'openstax',
      kind: 'read',
      title: 'Resistivity and Resistance',
      site: 'OpenStax',
      url: 'https://openstax.org/books/university-physics-volume-2/pages/9-3-resistivity-and-resistance',
      lang: 'en',
      depth: 3,
    },
  ],
  Deep: ZeroLine,
  deep: [
    {
      id: 'cold',
      kind: 'read',
      title: 'Low Temperature Resistivity',
      site: 'HyperPhysics, Georgia State University',
      url: 'https://hyperphysics.gsu.edu/hbase/electric/restmp.html',
      lang: 'en',
      depth: 4,
    },
    {
      id: 'onnes',
      kind: 'paper',
      title: 'Investigations into the properties of substances at low temperatures',
      site: 'Heike Kamerlingh Onnes, Nobel Lecture, 1913',
      url: 'https://www.nobelprize.org/prizes/physics/1913/onnes/lecture/',
      lang: 'en',
      depth: 5,
    },
  ],
  unknown: [
    {
      id: 'record',
      kind: 'read',
      title: 'University of Houston Physicists Break Superconductivity Temperature Record',
      site: 'University of Houston, 2026',
      url: 'https://www.uh.edu/news-events/stories/2026/march/03102026-ambient-pressure-superconductivity-record.php',
      lang: 'en',
      depth: 3,
    },
  ],
};
export default curious;
