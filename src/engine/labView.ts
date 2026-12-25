/**
 * Lab-screen state that belongs to the shell, not to an experiment: whether the student moved
 * the camera away from the stage's view (shows the reset button) and whether frame times were
 * poor (offers lite mode). Reset when a lab screen opens.
 */
import { create } from 'zustand';

export interface LabViewState {
  viewChanged: boolean;
  suggestLite: boolean;
  /** how far the portrait stage sheet is pulled up: the camera frames the bench above it */
  sheet: 'low' | 'mid' | 'full';
  /** a number pad is open inside the sheet: the sheet opens at least half way so every key shows */
  padOpen: boolean;
  /** where the student looks from: the bench from outside, or close up (the eye, the eyepiece) */
  look: 'bench' | 'close';
  /** the detailed theory film is open over the lab */
  studying: boolean;
  /** the "Still curious?" page is open over the lab */
  curious: boolean;
}

export const useLabView = create<LabViewState>()(() => ({
  viewChanged: false,
  suggestLite: false,
  sheet: 'low',
  padOpen: false,
  look: 'bench',
  studying: false,
  curious: false,
}));

export function resetLabView(): void {
  clearTimeout(soon);
  useLabView.setState({
    viewChanged: false,
    suggestLite: false,
    sheet: 'low',
    padOpen: false,
    look: 'bench',
    studying: false,
    curious: false,
  });
}

let soon: ReturnType<typeof setTimeout> | undefined;

/** Show the whole bench for a moment, then fly close (into the eye, the eyepiece, to the card). */
export function lookSoon(ms = 1500): void {
  clearTimeout(soon);
  useLabView.setState({ look: 'bench' });
  soon = setTimeout(() => useLabView.setState({ look: 'close' }), ms);
}

/** The student's own choice of view wins over a flight that is still to come. */
export function lookFrom(look: LabViewState['look']): void {
  clearTimeout(soon);
  useLabView.setState({ look });
}

/**
 * The stage panel's real height now, px (portrait; it changes with its content while a number pad
 * is open). Plain data read every frame; the same number is the CSS variable --panel-h.
 */
export const panelBox = { h: 0 };

/** Keep `panelBox` and --panel-h up to date for the panel element; returns the clean-up. */
export function watchPanel(el: HTMLElement): () => void {
  const root = el.parentElement;
  const measure = () => {
    panelBox.h = el.offsetHeight;
    root?.style.setProperty('--panel-h', `${panelBox.h}px`);
  };
  measure();
  const ro = new ResizeObserver(measure);
  ro.observe(el);
  return () => {
    ro.disconnect();
    panelBox.h = 0;
    root?.style.removeProperty('--panel-h');
  };
}
