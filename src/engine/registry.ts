/**
 * Experiment registry: the home screen lists these by section, and each built one is a lazily
 * loaded chunk (the home screen never loads three.js). To add an experiment, add an entry to
 * EXPERIMENTS and remove its line from PLANNED (see docs/EXPERIMENT_PLAYBOOK.md).
 */
import type { ComponentType } from 'react';
import type { CommonKey } from '../i18n';

/** Syllabus order on the home screen. */
export const SECTIONS = ['light', 'heat', 'electricity'] as const;
export type Section = (typeof SECTIONS)[number];

export interface ExperimentEntry {
  id: string;
  /** content version, stored in every attempt record */
  version: string;
  section: Section;
  numberKey: CommonKey;
  titleKey: CommonKey;
  load: () => Promise<{ default: ComponentType }>;
}

/** A lab sheet that is in the plan (docs/EXPERIMENTS_PLAN.md) but not built yet. */
export interface PlannedExperiment {
  /** as on the sheet: "21(i)", "28" */
  number: string;
  section: Section;
  titleKey: CommonKey;
}

export const EXPERIMENTS: readonly ExperimentEntry[] = [
  {
    id: 'exp25',
    version: '0.1.0',
    section: 'heat',
    numberKey: 'home.exp25.number',
    titleKey: 'home.exp25.title',
    load: () => import('../experiments/exp25/Exp25'),
  },
  {
    id: 'exp26',
    version: '0.1.0',
    section: 'heat',
    numberKey: 'home.exp26.number',
    titleKey: 'home.exp26.title',
    load: () => import('../experiments/exp26/Exp26'),
  },
  {
    id: 'exp27',
    version: '0.1.0',
    section: 'heat',
    numberKey: 'home.exp27.number',
    titleKey: 'home.exp27.title',
    load: () => import('../experiments/exp27/Exp27'),
  },
  {
    id: 'exp28',
    version: '0.1.0',
    section: 'heat',
    numberKey: 'home.exp28.number',
    titleKey: 'home.exp28.title',
    load: () => import('../experiments/exp28/Exp28'),
  },
  {
    id: 'exp29',
    version: '0.1.0',
    section: 'heat',
    numberKey: 'home.exp29.number',
    titleKey: 'home.exp29.title',
    load: () => import('../experiments/exp29/Exp29'),
  },
  {
    id: 'exp30',
    version: '0.1.0',
    section: 'heat',
    numberKey: 'home.exp30.number',
    titleKey: 'home.exp30.title',
    load: () => import('../experiments/exp30/Exp30'),
  },
  {
    id: 'exp31',
    version: '0.1.0',
    section: 'heat',
    numberKey: 'home.exp31.number',
    titleKey: 'home.exp31.title',
    load: () => import('../experiments/exp31/Exp31'),
  },
  {
    id: 'exp32',
    version: '0.1.0',
    section: 'electricity',
    numberKey: 'home.exp32.number',
    titleKey: 'home.exp32.title',
    load: () => import('../experiments/exp32/Exp32'),
  },
  {
    id: 'exp33',
    version: '0.1.0',
    section: 'electricity',
    numberKey: 'home.exp33.number',
    titleKey: 'home.exp33.title',
    load: () => import('../experiments/exp33/Exp33'),
  },
  {
    id: 'exp34',
    version: '0.1.0',
    section: 'electricity',
    numberKey: 'home.exp34.number',
    titleKey: 'home.exp34.title',
    load: () => import('../experiments/exp34/Exp34'),
  },
  {
    id: 'exp35',
    version: '0.1.0',
    section: 'electricity',
    numberKey: 'home.exp35.number',
    titleKey: 'home.exp35.title',
    load: () => import('../experiments/exp35/Exp35'),
  },
  {
    id: 'exp37',
    version: '0.1.0',
    section: 'electricity',
    numberKey: 'home.exp37.number',
    titleKey: 'home.exp37.title',
    load: () => import('../experiments/exp37/Exp37'),
  },
  {
    id: 'exp21i',
    version: '0.1.0',
    section: 'light',
    numberKey: 'home.exp21i.number',
    titleKey: 'home.exp21i.title',
    load: () => import('../experiments/exp21/Exp21i'),
  },
  {
    id: 'exp21ii',
    version: '0.1.0',
    section: 'light',
    numberKey: 'home.exp21ii.number',
    titleKey: 'home.exp21ii.title',
    load: () => import('../experiments/exp21/Exp21ii'),
  },
  {
    id: 'exp22i',
    version: '0.1.0',
    section: 'light',
    numberKey: 'home.exp22i.number',
    titleKey: 'home.exp22i.title',
    load: () => import('../experiments/exp22/Exp22i'),
  },
  {
    id: 'exp22ii',
    version: '0.1.0',
    section: 'light',
    numberKey: 'home.exp22ii.number',
    titleKey: 'home.exp22ii.title',
    load: () => import('../experiments/exp22/Exp22ii'),
  },
];

/** Every sheet in the folder is built (M10, 2026-12-20); the list stays for new sheets. */
export const PLANNED: readonly PlannedExperiment[] = [];

export function experimentById(id: string): ExperimentEntry | undefined {
  return EXPERIMENTS.find((e) => e.id === id);
}
