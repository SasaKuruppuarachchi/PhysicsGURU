/**
 * Every action on the spectrometer goes through `act`: it changes the simulation, redraws the
 * panels, and gives the moments that deserve a cheer (an image comes into view, a focus turns
 * sharp, the table is level, the image turns back at minimum deviation) as a notice with a sound.
 */
import { SPECTRO_PARAMS as P } from '../../sim/spectroParams';
import type { ImageKind, Spectrometer } from '../../sim/spectrometer';
import { minDeviationDeg } from '../../sim/spectroCalc';
import { spectro, touch, useRun } from './run';
import { notify, useGame } from './game';
import { variant, type Position } from './content';

/** The image read at each position: (i) the reflections; (ii) the refracted and the direct. */
export function imageFor(pos: Position): ImageKind {
  if (variant() === 'i') return pos === 'Q' ? 'reflectAC' : 'reflectAB';
  return pos === 'Q' ? 'refracted' : 'direct';
}

/** What was true before the action, to tell what changed. */
interface Marks {
  seen: Set<ImageKind>;
  eyepiece: boolean;
  telescope: boolean;
  slit: boolean;
  level: boolean;
  dev: number | null;
}

function marks(b: Spectrometer): Marks {
  return {
    seen: new Set(b.seen().map((i) => i.kind)),
    eyepiece: b.eyepieceOk(),
    telescope: b.telescopeOk(),
    slit: b.slitBlur() <= P.focusTolMm,
    level: b.levelled(),
    dev: b.deviation(),
  };
}

/** 21(ii): whether the image has turned back (cheered once). */
let lastDir = 0;
let lastTurn = 0;
let lastI: number | null = null;
let cheeredTurnBack = false;

export function resetTrace(): void {
  lastDir = 0;
  lastTurn = 0;
  lastI = null;
  cheeredTurnBack = false;
  useGame.setState({ trace: [] });
}

export function act(fn: (b: Spectrometer) => void): void {
  const b = spectro();
  const before = marks(b);
  fn(b);
  touch();
  const after = marks(b);
  const g = useGame.getState();
  const stage = g.stage;
  if (stage === 'eyepiece' && after.eyepiece && !before.eyepiece)
    notify({ lines: [{ key: 'cheer.wires' }], icon: '✨', cue: 'ok' });
  if (stage === 'telescope' && after.telescope && !before.telescope && after.eyepiece)
    notify({ lines: [{ key: 'cheer.distant' }], icon: '🌳', cue: 'ok' });
  if (stage === 'collimator' && after.slit && !before.slit && after.seen.has('direct'))
    notify({ lines: [{ key: 'cheer.slit' }], icon: '✨', cue: 'ok' });
  for (const k of after.seen)
    if (!before.seen.has(k) && (k === 'reflectAB' || k === 'reflectAC' || k === 'refracted')) {
      const seenBefore = useRun.getState().found[k];
      if (!seenBefore) {
        useRun.setState({ found: { ...useRun.getState().found, [k]: true } });
        notify({ lines: [{ key: `cheer.found.${k}` }], icon: '🔭', cue: 'ok' });
      }
    }
  if (stage === 'level' && after.level && !before.level)
    notify({ lines: [{ key: 'cheer.level' }], icon: '✅', cue: 'star' });
  // 21(ii): follow the deviation while the table turns
  if (after.dev !== null && before.dev !== null && Math.abs(after.dev - before.dev) > 1e-9) {
    const dir = Math.sign(after.dev - before.dev);
    const i = b.incidence();
    const turn = i !== null && lastI !== null ? Math.sign(i - lastI) : 0;
    if (i !== null) {
      const trace = [...g.trace, { i: Math.round(i * 100) / 100, dev: after.dev }];
      useGame.setState({ trace: trace.slice(-160) });
    }
    // the image turns back while the table keeps turning the same way
    if (
      lastDir < 0 &&
      dir > 0 &&
      turn !== 0 &&
      turn === lastTurn &&
      !cheeredTurnBack &&
      g.mode === 'practice'
    ) {
      cheeredTurnBack = true;
      notify({ lines: [{ key: 'cheer.turnBack' }], icon: '↩️', cue: 'star' });
    }
    lastDir = dir;
    if (turn !== 0) lastTurn = turn;
    lastI = i;
  }
}

/** The deviation now minus the least, arc-minutes (null: no refracted image). */
export function pastMinMin(b = spectro()): number | null {
  const d = b.deviation();
  if (d === null) return null;
  return (d - minDeviationDeg(b.hidden.A, b.hidden.n)) * 60;
}
