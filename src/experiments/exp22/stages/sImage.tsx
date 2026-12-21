/**
 * One image by no parallax. Real (22(i)): put the object pin beyond f, slide the search pin until
 * its tip and the image's tip stay together as the eye moves from side to side, then read u and
 * v. Virtual (mirror method): the object inside f (22(i)) or anywhere (concave, 22(ii)), the
 * mirror on the eye side of the lens, and pin B slid until its image in the mirror and the lens's
 * image stay together; then u, x and y (v = y − x).
 */
import { LENS_PARAMS as P } from '../../../sim/lensParams';
import type { StageModule } from '../../../engine/stages';
import type { Exp22Trial } from '../../../storage/attempt';
import { doneOf, planned, useGame } from '../game';
import { useRun } from '../run';
import { lookSoon } from '../../../engine/labView';
import { enterImage, imageFound, startedCount } from '../found';
import { useExpT } from '../i18n';
import {
  eyeSwung,
  range,
  setEyeBack,
  setEyeSide,
  setMirror,
  setObject,
  setPinB,
  setSearch,
  startMirrorMethod,
  startSearchMethod,
} from '../actions';
import { RepeatButton } from '../../../ui/RepeatButton';
import { BenchSlide } from '../ui/BenchSlide';
import { CONFIG, LENS_AT, MIRROR_X, variant } from '../content';
import { readOrder, submitDistance, truthOf } from '../readings';
import { offerStop, suggestedObjectAt, suggestedU } from '../trials';

type Kind = Exp22Trial['kind'];

/** The image is on the rule where a pin can reach it (real: on the eye side of the lens). */
function imageReachable(kind: Kind): boolean {
  const b = useRun.getState().bench;
  const img = b.image();
  if (!Number.isFinite(img.at)) return false;
  if (kind === 'real') return img.real && img.at >= range('search')[0] && img.at <= LENS_AT;
  return !img.real && b.idealMatch() !== null && b.idealMatch()! >= 0;
}

/** Open the number pad for the first distance (practice: only once there is no parallax). */
export function startReading(kind: Kind): void {
  const g = useGame.getState();
  const b = useRun.getState().bench;
  if (g.mode === 'practice') {
    if (!imageReachable(kind)) {
      useGame.setState({ feedback: { key: `image.none.${kind}`, tone: 'warn' } });
      return;
    }
    if (!eyeSwung()) {
      useGame.setState({ feedback: { key: 'image.swingFirst', tone: 'warn' } });
      return;
    }
    if (b.state.eyeBack < P.tags.eyeTooCloseCm) {
      useGame.setState({ feedback: { key: 'image.eyeClose', tone: 'warn' } });
      return;
    }
    const m = b.matchPoint();
    const at = b.image().at;
    if (m === null || Math.abs(m - at) > CONFIG.redoFromCm) {
      // the further of the two moves with the eye: say which way to slide the pin
      const far = m !== null && at > m;
      const key = m === null ? 'image.notYet' : `image.notYet.${far ? 'far' : 'near'}.${kind}`;
      useGame.setState({ feedback: { key, tone: 'warn' } });
      return;
    }
  }
  useGame.setState({ reading: { q: readOrder(kind)[0]! }, feedback: null });
}

function makePanel(kind: Kind) {
  return function Panel() {
    const et = useExpT();
    useRun((s) => s.ver);
    const g = useGame();
    const b = useRun.getState().bench;
    const s = b.state;
    const done = imageFound(kind, g);
    const last = doneOf(kind, g).at(-1);
    const tipKey =
      kind === 'real' ? 'real.tip' : variant() === 'i' ? 'virtual.tipI' : 'virtual.tip';
    return (
      <div className="image-panel">
        {!done && (
          <p className="muted" data-testid="u-tip">
            {et(tipKey, { u: suggestedU(kind), at: suggestedObjectAt(kind) })}
          </p>
        )}
        <BenchSlide
          label={et('item.object')}
          testId="slide-object"
          at={s.object}
          range={range('object')}
          onChange={setObject}
        />
        {kind === 'real' ? (
          s.search !== null && (
            <BenchSlide
              label={et('item.search')}
              testId="slide-search"
              at={s.search}
              range={range('search')}
              onChange={setSearch}
            />
          )
        ) : (
          <>
            {s.mirror !== null && (
              <BenchSlide
                label={et('item.mirror')}
                testId="slide-mirror"
                at={s.mirror}
                range={range('mirror')}
                onChange={setMirror}
              />
            )}
            {s.pinB !== null && (
              <BenchSlide
                label={et('item.pinB')}
                testId="slide-pinB"
                at={s.pinB}
                range={range('pinB')}
                onChange={setPinB}
              />
            )}
          </>
        )}
        {!done && (
          <div className="eye-controls eye-back">
            <span>
              {et(s.mirror !== null ? 'eye.back.pinB' : 'eye.back.search', { d: s.eyeBack })}
            </span>
            <RepeatButton
              className="icon"
              label={et('eye.nearer')}
              testId="eye-nearer"
              onStep={() => setEyeBack(useRun.getState().bench.state.eyeBack - 2)}
            >
              −
            </RepeatButton>
            <RepeatButton
              className="icon"
              label={et('eye.further')}
              testId="eye-further"
              onStep={() => setEyeBack(useRun.getState().bench.state.eyeBack + 2)}
            >
              +
            </RepeatButton>
          </div>
        )}
        {done && last ? (
          <p className="done-line" data-testid="image-done">
            ✓{' '}
            {kind === 'real'
              ? et('real.done', { u: last.u!.value, v: last.v!.value })
              : et('virtual.done', { u: last.u!.value, x: last.x!.value, y: last.y!.value })}
          </p>
        ) : (
          <button
            className="btn primary"
            data-testid="read-image"
            onClick={() => startReading(kind)}
          >
            {et(`${kind}.read`)}
          </button>
        )}
      </div>
    );
  };
}

/** The ideal no-parallax match for the next reading (tests, auto-fill). */
function fillIdeal(kind: Kind): void {
  const b = useRun.getState().bench;
  setObject(suggestedObjectAt(kind));
  if (kind === 'real') {
    const at = b.idealMatch();
    if (at !== null) setSearch(at);
  } else {
    setMirror(LENS_AT - MIRROR_X);
    const at = b.idealMatch();
    if (at !== null) setPinB(at);
  }
  setEyeSide(-1);
  setEyeSide(1);
  setEyeSide(0);
}

function makeStage(kind: Kind): StageModule {
  return {
    id: kind,
    camera: 'bench',
    titleKey: `stage.${kind}.title`,
    instrKey: `stage.${kind}.instr`,
    hintKey: `stage.${kind}.hint`,
    sheet: 'mid',
    enter: () => {
      enterImage(kind);
      if (kind === 'real') startSearchMethod();
      else startMirrorMethod();
      // the bench first, then into the eye behind the pin
      lookSoon();
    },
    useWaitingFor: () => {
      const et = useExpT();
      const done = useGame((g) => imageFound(kind, g));
      return done ? null : { key: `wait.${kind}`, vars: { read: et(`${kind}.read`) } };
    },
    beforeNext: async () => {
      await offerStop(kind);
      return true;
    },
    autoFill: () => {
      fillIdeal(kind);
      for (const q of readOrder(kind)) submitDistance(kind, q, truthOf(q)!);
    },
    Panel: makePanel(kind),
  };
}

export const realStage = makeStage('real');
export const virtualStage = makeStage('virtual');

/** "Image n/N" while taking readings. */
export function trialNote(kind: Kind): { n: number; total: number } {
  const g = useGame.getState();
  return { n: Math.min(startedCount(kind) + 1, planned(kind, g)), total: planned(kind, g) };
}
