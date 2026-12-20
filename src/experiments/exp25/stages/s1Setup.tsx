import type { StageModule } from '../../../engine/stages';
import { useRun } from '../run';
import { addMistake, useGame } from '../game';
import { PLACE_ITEMS, SETUP_ITEMS, type SetupItem } from '../scene/layout';
import { MoveIcon } from '../../../ui/icons';
import { useExpT, type Exp25Key } from '../i18n';

/** Tap-to-place (from the list or the 3D tray). */
export function placeItem(item: SetupItem): boolean {
  const run = useRun.getState();
  if (run.placed[item]) return true;
  useRun.setState({ placed: { ...run.placed, [item]: true } });
  // the "too shallow" warning stays until the bulb is put in deep
  if (useGame.getState().feedback?.key !== 'setup.shallow') useGame.setState({ feedback: null });
  return true;
}

/** How deep the bulb goes: sheet 25 has the bulb and the capillary in the water as far as they go. */
export function chooseDepth(depth: 'deep' | 'shallow'): boolean {
  if (depth === 'shallow') {
    const g = useGame.getState();
    if (!g.setupTried.includes('shallow'))
      useGame.setState({ setupTried: [...g.setupTried, 'shallow'] });
    addMistake('wrong_placement');
    useGame.setState({ feedback: { key: 'setup.shallow', tone: 'warn' } });
    return false;
  }
  const run = useRun.getState();
  useRun.setState({ placed: { ...run.placed, bulb: true } });
  useGame.setState({ feedback: null });
  return true;
}

function Panel() {
  const et = useExpT();
  const placed = useRun((s) => s.placed);
  return (
    <>
      <ul className="item-list">
        {PLACE_ITEMS.map((item) => (
          <li key={item}>
            <span>{et(`item.${item}` as Exp25Key)}</span>
            {placed[item] ? (
              <span className="done-tag" role="img" aria-label={et('setup.placed')}>
                ✓
              </span>
            ) : (
              <button
                className="btn small primary icon place-btn"
                data-testid={`place-${item}`}
                aria-label={et('setup.place')}
                title={et('setup.place')}
                onClick={() => placeItem(item)}
              >
                <MoveIcon />
              </button>
            )}
          </li>
        ))}
      </ul>
      <div className="gap-choice card">
        <p>{et('setup.depthAsk')}</p>
        {placed.bulb ? (
          <p data-testid="bulb-done">
            <span className="done-tag" aria-hidden>
              ✓
            </span>{' '}
            {et('setup.depthDone')}
          </p>
        ) : (
          <div className="stack gap-buttons">
            <button className="btn" data-testid="bulb-deep" onClick={() => chooseDepth('deep')}>
              ⬇️ {et('depth.deep')}
            </button>
            <button
              className="btn"
              data-testid="bulb-shallow"
              onClick={() => chooseDepth('shallow')}
            >
              ↘️ {et('depth.shallow')}
            </button>
          </div>
        )}
      </div>
      <div className="card">
        <p>{et('setup.verticalAsk')}</p>
        {placed.vertical ? (
          <p data-testid="vertical-done">
            <span className="done-tag" aria-hidden>
              ✓
            </span>{' '}
            {et('setup.verticalDone')}
          </p>
        ) : (
          <button
            className="btn"
            data-testid="check-vertical"
            onClick={() => placeItem('vertical')}
          >
            📐 {et('setup.verticalCheck')}
          </button>
        )}
      </div>
    </>
  );
}

export const setupStage: StageModule = {
  id: 'setup',
  camera: 'setup',
  titleKey: 'stage.setup.title',
  instrKey: 'stage.setup.instr',
  hintKey: 'stage.setup.hint',
  useWaitingFor: () =>
    useRun((s) => {
      if (!PLACE_ITEMS.every((i) => s.placed[i])) return 'wait.setup';
      if (!s.placed.bulb) return 'wait.bulb';
      return s.placed.vertical ? null : 'wait.vertical';
    }),
  autoFill: () => {
    useRun.setState({
      placed: Object.fromEntries(SETUP_ITEMS.map((k) => [k, true])) as Record<SetupItem, boolean>,
    });
  },
  Panel,
};
