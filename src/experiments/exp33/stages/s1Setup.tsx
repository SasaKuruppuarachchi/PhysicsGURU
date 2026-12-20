import type { StageModule } from '../../../engine/stages';
import { useRun } from '../run';
import { addMistake, useGame } from '../game';
import { GAP_ITEMS, SETUP_ITEMS, type SetupItem } from '../scene/layout';
import { MoveIcon } from '../../../ui/icons';
import { useExpT, type Exp33Key } from '../i18n';

const BENCH_ITEMS = SETUP_ITEMS.filter((i) => !GAP_ITEMS.includes(i));

/** Tap-to-place (from the list or the 3D tray); the box and the coil go in by `chooseLeftGap`. */
export function placeItem(item: SetupItem): boolean {
  const run = useRun.getState();
  if (run.placed[item]) return true;
  if (GAP_ITEMS.includes(item)) return chooseLeftGap(item === 'box' ? 'box' : 'coil');
  useRun.setState({ placed: { ...run.placed, [item]: true } });
  useGame.setState({ feedback: null });
  return true;
}

/** Which part goes into the left gap: the sheet puts R′ (the box) there, R on the right. */
export function chooseLeftGap(part: 'box' | 'coil'): boolean {
  const run = useRun.getState();
  if (part === 'coil') {
    const g = useGame.getState();
    if (!g.setupTried.includes('coil-left'))
      useGame.setState({ setupTried: [...g.setupTried, 'coil-left'] });
    addMistake('swapped_gaps');
    useGame.setState({ feedback: { key: 'setup.swapped', tone: 'warn' } });
    return false;
  }
  useRun.setState({ placed: { ...run.placed, box: true, coil: true } });
  useGame.setState({ feedback: null });
  return true;
}

function Panel() {
  const et = useExpT();
  const placed = useRun((s) => s.placed);
  return (
    <>
      <ul className="item-list">
        {BENCH_ITEMS.map((item) => (
          <li key={item}>
            <span>{et(`item.${item}` as Exp33Key)}</span>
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
        <p>{et('setup.gapAsk')}</p>
        {placed.box ? (
          <p data-testid="gaps-done">
            <span className="done-tag" aria-hidden>
              ✓
            </span>{' '}
            {et('setup.gapsDone')}
          </p>
        ) : (
          <div className="row gap-buttons">
            <button className="btn" data-testid="gap-left-box" onClick={() => chooseLeftGap('box')}>
              ◧ {et('item.box')}
            </button>
            <button
              className="btn"
              data-testid="gap-left-coil"
              onClick={() => chooseLeftGap('coil')}
            >
              ◧ {et('item.coil')}
            </button>
          </div>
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
  useWaitingFor: () => useRun((s) => (SETUP_ITEMS.every((i) => s.placed[i]) ? null : 'wait.setup')),
  autoFill: () => {
    useRun.setState({
      placed: Object.fromEntries(SETUP_ITEMS.map((k) => [k, true])) as Record<SetupItem, boolean>,
    });
  },
  Panel,
};
