/**
 * A theory intro (D72): a short film in the practical's own 3D scene, played before the first
 * step. Everything in it is a pure function of ONE time value (seconds), so it can be paused,
 * skipped, stepped and tested; the player (src/ui/TheoryPlayer.tsx) owns the clock. The last frame
 * is the practical's first view, so the film becomes the lab without a cut.
 */
import type { ComponentType, ReactNode } from 'react';
import type * as THREE from 'three';
import type { FilmSounds } from '../sound/film';

export interface Shot {
  position: THREE.Vector3;
  target: THREE.Vector3;
  /** view offset in px (the subject beside the stage panel in the last frame) */
  offX: number;
  offY: number;
  /** camera to subject, m */
  dist: number;
}

/** Words or symbols that float at a point of the scene. HTML, never WebGL text. */
export interface LabelSpec {
  id: string;
  from: number;
  to: number;
  /** world point the label belongs to */
  at: (t: number) => THREE.Vector3;
  /** offset in metres along the camera's right and up; portrait or landscape */
  off: (t: number, land: boolean) => [number, number];
  /** extra scale over time (default 1) */
  grow?: (t: number) => number;
  /** a line from the label to its point */
  leader?: boolean;
  /** from this time only the parts marked .c keep full strength */
  focus?: number;
  /** stands where its point will be in the last frame (words over a moving camera) */
  settle?: boolean;
  cls:
    | 'cap'
    | 'tag hot'
    | 'tag cold'
    | 'tag same'
    | 'term hot'
    | 'term cold'
    | 'term same'
    | 'eq'
    | 'note';
  /** a caption: its words come in one after another */
  words?: string;
  /** a text that changes with time (a running reading) */
  text?: (t: number) => string;
  node?: ReactNode;
}

/** The film stops here for the student's guess, and goes on by itself after `wait` seconds. */
export interface Guess {
  at: number;
  wait: number;
  question: string;
  choices: { label: string; right: boolean }[];
  /** where the choices hang */
  point: THREE.Vector3;
  /** when the answer is on screen: the student's own guess gets its ✓ or ✗ */
  show: [number, number];
  yours: (label: string) => string;
}

export interface Theory {
  duration: number;
  /** start of each beat and the frame that stands for it with reduced motion */
  beats: readonly { at: number; still: number }[];
  shotAt: (t: number, w: number, h: number) => Shot;
  /** 0 = the lab's light … 1 = the room dark */
  dark: (t: number) => number;
  /** moments that use every shader once, drawn before the start */
  warmUp: readonly number[];
  Stage: ComponentType<{ lite: boolean; clock: { t: number } }>;
  /** the words, in the student's language (`et`: the experiment's translator) */
  labels: (et: (key: string) => string) => LabelSpec[];
  /** what is heard, by story time (D83); a film without it shows no loudspeaker */
  sounds?: FilmSounds;
  guess?: (et: (key: string, vars?: Record<string, string | number>) => string) => Guess;
}
