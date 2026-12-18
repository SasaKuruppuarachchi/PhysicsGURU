/**
 * Lab-screen state that belongs to the shell, not to an experiment: whether the student moved
 * the camera away from the stage's view (shows the reset button) and whether frame times were
 * poor (offers lite mode). Reset when a lab screen opens.
 */
import { create } from 'zustand';

export interface LabViewState {
  viewChanged: boolean;
  suggestLite: boolean;
}

export const useLabView = create<LabViewState>()(() => ({
  viewChanged: false,
  suggestLite: false,
}));

export function resetLabView(): void {
  useLabView.setState({ viewChanged: false, suggestLite: false });
}
