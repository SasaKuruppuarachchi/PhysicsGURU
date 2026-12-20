/**
 * Reading a telescope position on both verniers: the telescope turned to the image, clamped,
 * the vertical cross-wire set on the image with the tangent screw (magnified), then V₁ and V₂
 * read (main scale, then the vernier division). 21(i): Q and P are the reflections from faces AC
 * and AB. 21(ii): Q is minimum deviation; at P the prism is taken off and the direct image read.
 */
import type { StageModule } from '../../../engine/stages';
import { pointAt } from '../../../sim/spectroProcedure';
import { fmtDM } from '../../../sim/spectroCalc';
import { act, imageFor } from '../actions';
import { useRun } from '../run';
import { positionDone, useGame } from '../game';
import { useExpT, type Exp21Key } from '../i18n';
import { canRead, readExactly } from '../readings';
import { variant, type Position, type VernierId } from '../content';
import { TelescopeControls } from './controls';

const THETA: Record<Position, Record<VernierId, string>> = {
  Q: { 1: 'θ₁', 2: 'θ₂' },
  P: { 1: 'θ₃', 2: 'θ₄' },
};

function ReadButtons({ pos }: { pos: Position }) {
  const et = useExpT();
  useRun((s) => s.ver);
  const practice = useGame((s) => s.mode === 'practice');
  const at = useGame((s) => s.readings[pos]);
  const busy = useGame((s) => s.reading !== null);
  const why = canRead(pos, practice);
  return (
    <div className="stack">
      <div className="row read-row">
        {([1, 2] as const).map((v) => {
          const e = v === 1 ? at.v1 : at.v2;
          return e ? (
            <p key={v} className="gauge-done" data-testid={`read-${pos}-${v}-done`}>
              <span className="done-tag" aria-hidden>
                ✓
              </span>{' '}
              {THETA[pos][v]} = {fmtDM(e.value)}
            </p>
          ) : (
            <button
              key={v}
              className="btn primary"
              data-testid={`read-${pos}-${v}`}
              disabled={busy || why !== null}
              onClick={() => {
                useRun.setState({ vernier: v });
                useGame.setState({ reading: { pos, v, step: 'main' }, feedback: null });
              }}
            >
              {et('read.button', { v: v === 1 ? 'V₁' : 'V₂', t: THETA[pos][v] })}
            </button>
          );
        })}
      </div>
      {why && !positionDone(pos) && (
        <p className="muted small" data-testid="read-why">
          {et(why as Exp21Key)}
        </p>
      )}
    </div>
  );
}

function makePanel(pos: Position) {
  return function Panel() {
    const et = useExpT();
    useRun((s) => s.ver);
    const prism = useRun((s) => s.spectro.state.prism !== null);
    // 21(ii), direct position: the prism comes off first
    if (variant() === 'ii' && pos === 'P' && prism)
      return (
        <button
          className="btn primary"
          data-testid="remove-prism"
          onClick={() => act((b) => b.removePrism())}
        >
          {et('prism.remove')}
        </button>
      );
    return (
      <div className="stack">
        <TelescopeControls />
        <ReadButtons pos={pos} />
      </div>
    );
  };
}

function readStage(pos: Position): StageModule {
  const id = pos === 'Q' ? 'readQ' : 'readP';
  return {
    id,
    camera: 'top',
    titleKey: `stage.${id}.title`,
    instrKey: `stage.${id}.instr`,
    hintKey: `stage.${id}.hint`,
    sheet: 'mid',
    enter: () => {
      useRun.setState({ magnify: false, vernier: 1 });
      // a new position: the telescope must turn freely to it (it was clamped at Q)
      if (pos === 'P') act((b) => b.clampTelescope(false));
    },
    useWaitingFor: () => {
      const done = useGame((s) => positionDone(pos, s));
      return done ? null : { key: 'wait.read', vars: { pos } };
    },
    autoFill: () => {
      act((b) => {
        if (variant() === 'ii' && pos === 'P') b.removePrism();
        pointAt(b, imageFor(pos));
      });
      readExactly(pos, 1);
      readExactly(pos, 2);
      act((b) => b.clampTelescope(false));
    },
    Panel: makePanel(pos),
  };
}

export const readQStage = readStage('Q');
export const readPStage = readStage('P');
