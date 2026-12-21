/**
 * Adjusting the spectrometer (both sheets): the eyepiece until the cross-wires are sharp; the
 * telescope's objective until a distant object is sharp (parallel light); then the telescope in
 * line with the collimator, the slit narrow, and the collimator until the slit's image is sharp
 * on the cross-wires. Practice waits until each is right; the exam lets the student go on, and
 * a step left wrong is a mistake.
 */
import type { StageModule } from '../../../engine/stages';
import { SPECTRO_PARAMS as P } from '../../../sim/spectroParams';
import { focusAll } from '../../../sim/spectroProcedure';
import { act } from '../actions';
import { stopTurning, turnTo, WALL_AT, WINDOW_AT } from '../aim';
import { useRun, spectro } from '../run';
import { addMistake, patchProcedure, useGame } from '../game';
import { FocusSlider, TelescopeControls } from './controls';

const exam = () => useGame.getState().mode === 'exam';

export const eyepieceStage: StageModule = {
  id: 'eyepiece',
  camera: 'overview',
  titleKey: 'stage.eyepiece.title',
  instrKey: 'stage.eyepiece.instr',
  hintKey: 'stage.eyepiece.hint',
  sheet: 'mid',
  useWaitingFor: () => {
    const ok = useRun((s) => s.ver >= 0 && s.spectro.eyepieceOk());
    const isExam = useGame((s) => s.mode === 'exam');
    return ok || isExam ? null : 'wait.wires';
  },
  beforeNext: async () => {
    const ok = spectro().eyepieceOk();
    patchProcedure({ eyepiece: ok });
    if (!ok && exam()) addMistake('crosswires_blurred', spectro().crosswireBlur());
    return true;
  },
  enter: () => turnTo(WALL_AT),
  autoFill: () => act((b) => b.setEyepiece(b.hidden.eyeStar)),
  Panel: () => (
    <div className="stack">
      <FocusSlider id="eyepiece" />
    </div>
  ),
};

export const telescopeStage: StageModule = {
  id: 'telescope',
  camera: 'overview',
  titleKey: 'stage.telescope.title',
  instrKey: 'stage.telescope.instr',
  hintKey: 'stage.telescope.hint',
  sheet: 'mid',
  useWaitingFor: () => {
    const ok = useRun((s) => s.ver >= 0 && s.spectro.telescopeOk());
    const isExam = useGame((s) => s.mode === 'exam');
    return ok || isExam ? null : 'wait.distant';
  },
  beforeNext: async () => {
    const ok = spectro().telescopeOk();
    patchProcedure({ telescope: ok });
    if (!ok && exam()) addMistake('telescope_unfocused', spectro().distantBlur());
    return true;
  },
  enter: () => turnTo(WINDOW_AT),
  autoFill: () => act((b) => b.setObjective(b.hidden.telStar)),
  Panel: () => (
    <div className="stack">
      <FocusSlider id="objective" />
      <FocusSlider id="eyepiece" />
    </div>
  ),
};

/** The direct image near the cross-wires (within the field's middle half). */
function directInView(): boolean {
  const im = spectro()
    .seen()
    .find((i) => i.kind === 'direct');
  return !!im && Math.abs(im.x) < P.fieldDeg / 2;
}

export const collimatorStage: StageModule = {
  id: 'collimator',
  camera: 'top',
  titleKey: 'stage.collimator.title',
  instrKey: 'stage.collimator.instr',
  hintKey: 'stage.collimator.hint',
  sheet: 'mid',
  useWaitingFor: () => {
    useRun((s) => s.ver);
    const isExam = useGame((s) => s.mode === 'exam');
    const b = spectro();
    if (!directInView()) return 'wait.direct';
    if (isExam) return null;
    if (b.state.slit > P.slitGoodMm[1]) return 'wait.slitWide';
    if (b.state.slit < P.slitGoodMm[0]) return 'wait.slitNarrow';
    if (b.slitBlur() > P.focusTolMm) return 'wait.slitSharp';
    return null;
  },
  beforeNext: async () => {
    const b = spectro();
    const parallel = b.collimatorOk() && b.telescopeOk();
    patchProcedure({ collimator: parallel, slit: b.slitOk() });
    if (exam()) {
      if (!parallel) addMistake('not_parallel', b.state.collimator - b.hidden.colStar);
      if (b.state.slit > P.slitGoodMm[1]) addMistake('slit_wide', b.state.slit);
    }
    return true;
  },
  enter: stopTurning,
  autoFill: () =>
    act((b) => {
      focusAll(b);
      b.clampTelescope(false);
      b.setTelescope(0);
    }),
  Panel: () => (
    <div className="stack">
      <TelescopeControls />
      <FocusSlider id="slit" />
      <FocusSlider id="collimator" />
    </div>
  ),
};
