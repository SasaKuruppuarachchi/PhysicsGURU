/**
 * Feedback panel state, and the "where am I" probe the lab screen registers while an experiment
 * is open (so the shared button needs nothing from each experiment).
 */
import { create } from 'zustand';
import type { ReportWhere } from './payload';

/** Turn the report button on or off for a build (on for the Phase 0 human tests, D64). */
export const FEEDBACK_ENABLED = true;

export interface LabProbe {
  /** the experiment's title in the current language, for the "attached" line */
  title: string;
  where: () => Omit<ReportWhere, 'screen'>;
  /** the experiment's game and run stores, pruned to JSON by the caller */
  state: () => unknown;
}

interface FeedbackState {
  open: boolean;
  /** unsent reports on this device */
  waiting: number;
  probe: LabProbe | null;
  setOpen: (open: boolean) => void;
}

export const useFeedback = create<FeedbackState>()((set) => ({
  open: false,
  waiting: 0,
  probe: null,
  setOpen: (open) => set({ open }),
}));
