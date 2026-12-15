/**
 * Experiment registry: the home screen lists these, and each one is a lazily loaded chunk.
 * To add an experiment, add an entry here (see README "How to add a new experiment").
 */
import type { ComponentType } from 'react';
import type { CommonKey } from '../i18n';

export interface ExperimentEntry {
  id: string;
  /** content version, stored in every attempt record */
  version: string;
  numberKey: CommonKey;
  titleKey: CommonKey;
  load: () => Promise<{ default: ComponentType }>;
}

export const EXPERIMENTS: readonly ExperimentEntry[] = [
  {
    id: 'exp26',
    version: '0.1.0',
    numberKey: 'home.exp26.number',
    titleKey: 'home.exp26.title',
    load: () => import('../experiments/exp26/Exp26'),
  },
];

export function experimentById(id: string): ExperimentEntry | undefined {
  return EXPERIMENTS.find((e) => e.id === id);
}
