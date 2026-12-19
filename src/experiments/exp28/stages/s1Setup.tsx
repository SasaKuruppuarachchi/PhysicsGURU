import type { StageModule } from '../../../engine/stages';
import { useRun } from '../run';
import { addMistake, useGame } from '../game';
import { SETUP_ITEMS, type SetupItem } from '../scene/layout';
import { MoveIcon } from '../../../ui/icons';
import { useExpT, type Exp28Key } from '../i18n';

/** Which item must already be placed before this one. */
const NEEDS: Partial<Record<SetupItem, SetupItem>> = { calorimeter: 'supports' };

/** Tap-to-place (from the list or the 3D tray); also used by drag-and-drop. */
export function placeItem(item: SetupItem): boolean {
  const run = useRun.getState();
  if (run.placed[item]) return true;
  const need = NEEDS[item];
  if (need && !run.placed[need]) {
    const g = useGame.getState();
    if (!g.setupTried.includes(item)) useGame.setState({ setupTried: [...g.setupTried, item] });
    addMistake('wrong_placement');
    useGame.setState({ feedback: { key: 'setup.needSupports', tone: 'warn' } });
    return false;
  }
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
          <span>{et(`item.${item}` as Exp28Key)}</span>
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
  beforeNext: async () => {
    useRun.getState().lab.setSupports(true);
    return true;
  },
  autoFill: () => {
    useRun.setState({
      placed: Object.fromEntries(SETUP_ITEMS.map((k) => [k, true])) as Record<SetupItem, boolean>,
    });
  },
  Panel,
};
