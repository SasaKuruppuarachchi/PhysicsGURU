import type { StageModule } from '../../../engine/stages';
import { useRun } from '../run';
import { useGame } from '../game';
import { SETUP_ITEMS, type SetupItem } from '../scene/layout';
import { MoveIcon } from '../../../ui/icons';
import { useExpT, type Exp32Key } from '../i18n';

/** Tap-to-place (from the list or the 3D tray). */
export function placeItem(item: SetupItem): boolean {
  const run = useRun.getState();
  if (run.placed[item]) return true;
  useRun.setState({ placed: { ...run.placed, [item]: true } });
  useGame.setState({ feedback: null });
  return true;
}

function Panel() {
  const et = useExpT();
  const placed = useRun((s) => s.placed);
  return (
    <ul className="item-list">
      {SETUP_ITEMS.map((item) => (
        <li key={item}>
          <span>{et(`item.${item}` as Exp32Key)}</span>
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
