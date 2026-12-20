/**
 * 21(i): the prism on the table with its apex to the collimator; the reflections from face AB
 * (at P) and face AC (at Q) found with the telescope; the screws turned (F and E at P, D and E at
 * Q, again and again) until both images sit symmetrically on the horizontal cross-wire.
 */
import type { StageModule } from '../../../engine/stages';
import { level } from '../../../sim/spectroProcedure';
import { act } from '../actions';
import { useRun, spectro } from '../run';
import { addMistake, patchProcedure, useGame } from '../game';
import { useExpT } from '../i18n';
import { ScrewControls, TelescopeControls } from './controls';

/** How far each face's image sits off the horizontal cross-wire, arc-minutes. */
function Offsets() {
  const et = useExpT();
  useRun((s) => s.ver);
  const b = spectro();
  const practice = useGame((s) => s.mode === 'practice');
  const found = useRun((s) => s.found);
  if (!practice || !b.state.prism) return null;
  const row = (face: 'AB' | 'AC', pos: 'P' | 'Q') => {
    // only once its image has been found in the telescope
    if (!found[face === 'AB' ? 'reflectAB' : 'reflectAC']) return null;
    const t = b.faceTilt(face)!;
    const ok = Math.abs(t * 60) <= 6;
    return (
      <li key={face} data-testid={`level-${pos}`}>
        {ok ? '✅' : '↕'} {et('level.row', { pos, face })}{' '}
        <b>{ok ? et('level.centred') : t > 0 ? et('level.high') : et('level.low')}</b>
      </li>
    );
  };
  return <ul className="plain-list">{[row('AB', 'P'), row('AC', 'Q')]}</ul>;
}

function Panel() {
  const et = useExpT();
  useRun((s) => s.ver);
  const placed = useRun((s) => s.spectro.state.prism !== null);
  if (!placed)
    return (
      <button
        className="btn primary"
        data-testid="place-prism"
        onClick={() => act((b) => b.placePrism('apex'))}
      >
        🔺 {et('prism.placeApex')}
      </button>
    );
  return (
    <div className="stack">
      <TelescopeControls />
      <Offsets />
      <ScrewControls />
      <p className="muted small">{et('level.order')}</p>
    </div>
  );
}

export const levelStage: StageModule = {
  id: 'level',
  camera: 'table',
  titleKey: 'stage.level.title',
  instrKey: 'stage.level.instr',
  hintKey: 'stage.level.hint',
  sheet: 'mid',
  useWaitingFor: () => {
    useRun((s) => s.ver);
    const isExam = useGame((s) => s.mode === 'exam');
    const found = useRun((s) => s.found);
    const b = spectro();
    if (!b.state.prism) return 'wait.prism';
    if (!found.reflectAB || !found.reflectAC) return 'wait.bothImages';
    return b.levelled() || isExam ? null : 'wait.level';
  },
  beforeNext: async () => {
    const ok = spectro().levelled();
    patchProcedure({ levelled: ok });
    if (!ok) addMistake('table_not_level');
    return true;
  },
  autoFill: () => {
    act((b) => {
      if (!b.state.prism) b.placePrism('apex');
      level(b);
    });
    useRun.setState({ found: { ...useRun.getState().found, reflectAB: true, reflectAC: true } });
  },
  Panel,
};
