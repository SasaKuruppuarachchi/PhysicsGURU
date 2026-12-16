import type { StageModule } from '../../../engine/stages';
import { useRun } from '../run';
import { addMistake, useGame } from '../game';
import { SETUP_ITEMS, type SetupItem } from '../scene/layout';
import { MoveIcon } from '../../../ui/icons';
import { useExpT, type Exp26Key } from '../i18n';

/** Which item must already be placed before this one. */
const NEEDS: Partial<Record<SetupItem, SetupItem>> = {
  heater: 'heaterTripod',
  calorimeter: 'calTripod',
};
const REQUIRED: SetupItem[] = SETUP_ITEMS.filter((i) => i !== 'screen');

/** Tap-to-place (from the list or the 3D tray); also used by drag-and-drop. */
export function placeItem(item: SetupItem): boolean {
  const run = useRun.getState();
  if (run.placed[item]) return true;
  const need = NEEDS[item];
  if (need && !run.placed[need]) {
    const g = useGame.getState();
    if (!g.setupTried.includes(item)) useGame.setState({ setupTried: [...g.setupTried, item] });
    addMistake('wrong_placement');
    useGame.setState({ feedback: { key: 'setup.needTripod', tone: 'warn' } });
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
          <span>{et(`item.${item}` as Exp26Key)}</span>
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
  useWaitingFor: () => useRun((s) => (REQUIRED.every((i) => s.placed[i]) ? null : 'wait.setup')),
  beforeNext: async (confirm) => {
    const run = useRun.getState();
    if (!run.placed.screen) {
      if (!(await confirm('setup.confirmMissing'))) return false;
      addMistake('missing_screen');
    }
    run.lab.setScreen(run.placed.screen);
    return true;
  },
  autoFill: () => {
    useRun.setState({
      placed: Object.fromEntries(SETUP_ITEMS.map((k) => [k, true])) as Record<SetupItem, boolean>,
    });
  },
  Panel,
};
