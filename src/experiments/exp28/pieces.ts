/**
 * The piece in the tongs: take one from the bowl, blot it on the filter paper, carry it over the
 * water, lower it while the button is held, let go. Letting go above the water may splash.
 */
import { CONFIG } from './content';
import { NO_PIECE, useRun } from './run';
import { addMistake, patchTrial, useGame } from './game';

export function takePiece(): void {
  useRun.setState({
    held: { phase: 'bowl', t: 0, blotted: false, height: CONFIG.lowerFrom },
    lowering: false,
  });
  useGame.setState({ feedback: null });
}

export function blotPiece(): void {
  const h = useRun.getState().held;
  if (h.phase !== 'bowl' && h.phase !== 'paper') return;
  useRun.setState({ held: { ...h, phase: 'paper', t: 0, blotted: true } });
}

/** The lower button went down: carry the piece over the water first, then lower it. */
export function startLowering(): void {
  const run = useRun.getState();
  const h = run.held;
  if (h.phase === 'none') return;
  if (h.phase === 'bowl' || h.phase === 'paper')
    useRun.setState({ held: { ...h, phase: 'above', t: 0 } });
  useRun.setState({ lowering: true });
}

/** The lower button came up: once over the water, the piece is let go where it is. */
export function stopLowering(): void {
  const h = useRun.getState().held;
  useRun.setState({ lowering: false });
  if (h.phase === 'lowering') releasePiece();
}

/** Let go of the piece at its present height above the water. */
export function releasePiece(): void {
  const run = useRun.getState();
  const h = run.held;
  if (h.phase === 'none') return;
  const height = h.phase === 'lowering' ? h.height : CONFIG.lowerFrom;
  const r = run.lab.addPiece({ blotted: h.blotted, releaseHeight: height });
  useRun.setState({
    held: NO_PIECE,
    lowering: false,
    splashCount: run.splashCount + (r.splashed ? 1 : 0),
  });
  patchTrial({ pieces: run.lab.state.log.piecesAdded });
  if (r.splashed) {
    addMistake('splash');
    if (useGame.getState().mode === 'practice')
      useGame.setState({ feedback: { key: 'ice.splashed', tone: 'warn' } });
  }
}
