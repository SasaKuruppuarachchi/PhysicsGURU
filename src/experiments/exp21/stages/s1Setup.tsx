/** Set the sodium lamp close behind the slit and switch it on. */
import type { StageModule } from '../../../engine/stages';
import { MoveIcon } from '../../../ui/icons';
import { useRun } from '../run';
import { useGame } from '../game';
import { act } from '../actions';
import { useExpT } from '../i18n';

function Panel() {
  const et = useExpT();
  useRun((s) => s.ver);
  const st = useRun((s) => s.spectro.state);
  return (
    <div className="stack">
      <ul className="item-list">
        <li>
          <span>{et('item.lamp')}</span>
          {st.lampAtSlit ? (
            <span className="done-tag" role="img" aria-label={et('setup.placed')}>
              ✓
            </span>
          ) : (
            <button
              className="btn small primary icon place-btn"
              data-testid="place-lamp"
              aria-label={et('setup.place')}
              title={et('setup.place')}
              onClick={() => {
                act((b) => b.setLampAtSlit(true));
                useGame.setState({ feedback: null });
              }}
            >
              <MoveIcon />
            </button>
          )}
        </li>
      </ul>
      <button
        className={'btn' + (st.lampOn ? '' : ' primary')}
        aria-pressed={st.lampOn}
        data-testid="lamp-switch"
        disabled={!st.lampAtSlit}
        onClick={() => act((b) => b.setLamp(!st.lampOn))}
      >
        💡 {st.lampOn ? et('lamp.off') : et('lamp.on')}
      </button>
      {st.lampOn && <p className="muted small">{et('lamp.note')}</p>}
    </div>
  );
}

export const setupStage: StageModule = {
  id: 'setup',
  camera: 'setup',
  titleKey: 'stage.setup.title',
  instrKey: 'stage.setup.instr',
  hintKey: 'stage.setup.hint',
  sheet: 'mid',
  useWaitingFor: () =>
    useRun((s) =>
      s.ver >= 0 && !s.spectro.state.lampAtSlit
        ? 'wait.lamp'
        : !s.spectro.state.lampOn
          ? 'wait.lampOn'
          : null,
    ),
  autoFill: () => {
    act((b) => {
      b.setLampAtSlit(true);
      b.setLamp(true);
    });
  },
  Panel,
};
