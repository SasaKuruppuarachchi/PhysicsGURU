import type { StageModule } from '../../../engine/stages';
import { useRun } from '../run';
import { addMistake, useGame } from '../game';
import { SETUP_ITEMS, type SetupItem } from '../scene/layout';
import { MoveIcon } from '../../../ui/icons';
import { useExpT, type Exp29Key } from '../i18n';

/** Which item must already be placed before this one. */
const NEEDS: Partial<Record<SetupItem, SetupItem>> = { supports: 'jacket' };

function tried(what: string): void {
  const g = useGame.getState();
  if (!g.setupTried.includes(what)) useGame.setState({ setupTried: [...g.setupTried, what] });
}

/** Tap-to-place (from the list or the 3D tray); also used by drag-and-drop. */
export function placeItem(item: SetupItem): boolean {
  const run = useRun.getState();
  if (run.placed[item]) return true;
  const need = NEEDS[item];
  if (need && !run.placed[need]) {
    tried(item);
    addMistake('wrong_placement');
    useGame.setState({ feedback: { key: 'setup.needJacket', tone: 'warn' } });
    return false;
  }
  useRun.setState({ placed: { ...run.placed, [item]: true } });
  if (useGame.getState().feedback?.key !== 'setup.shallow') useGame.setState({ feedback: null });
  return true;
}

/** The pressure tube's lower end: under the water (sheet note 3), or above it (refused). */
export function chooseTube(deep: boolean): boolean {
  if (!deep) {
    tried('shallow');
    addMistake('wrong_placement');
    useGame.setState({ feedback: { key: 'setup.shallow', tone: 'warn' } });
    return false;
  }
  useRun.setState({ tubeDeep: true });
  useGame.setState({ feedback: null });
  return true;
}

/** Light the burner on a gentle flame (sheet step 2: then weigh m₁ while it heats). */
export function lightBurner(): void {
  useRun.getState().lab.setFlame('gentle');
  useRun.setState({ hudTick: useRun.getState().hudTick + 1e-6 });
}

function Panel() {
  const et = useExpT();
  const placed = useRun((s) => s.placed);
  const deep = useRun((s) => s.tubeDeep);
  const lit = useRun((s) => (s.hudTick >= 0 ? s.lab.state.gen.flame !== 'off' : false));
  return (
    <div className="stack">
      <ul className="item-list">
        {SETUP_ITEMS.map((item) => (
          <li key={item}>
            <span>{et(`item.${item}` as Exp29Key)}</span>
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
      <div className="gap-choice">
        <p>{et('setup.tubeAsk')}</p>
        {deep ? (
          <p data-testid="tube-done">
            <span className="done-tag" aria-hidden>
              ✓
            </span>{' '}
            {et('setup.tubeDone')}
          </p>
        ) : (
          <div className="row gap-buttons">
            <button className="btn" data-testid="tube-deep" onClick={() => chooseTube(true)}>
              ⬇️ {et('tube.deep')}
            </button>
            <button className="btn" data-testid="tube-shallow" onClick={() => chooseTube(false)}>
              ↕️ {et('tube.shallow')}
            </button>
          </div>
        )}
      </div>
      {lit ? (
        <p data-testid="burner-lit">
          <span className="done-tag" aria-hidden>
            ✓
          </span>{' '}
          🔥 {et('setup.burnerLit')}
        </p>
      ) : (
        <button
          className="btn primary"
          data-testid="light-burner"
          disabled={!deep}
          onClick={lightBurner}
        >
          🔥 {et('setup.light')}
        </button>
      )}
    </div>
  );
}

export const setupStage: StageModule = {
  id: 'setup',
  camera: 'setup',
  titleKey: 'stage.setup.title',
  instrKey: 'stage.setup.instr',
  hintKey: 'stage.setup.hint',
  useWaitingFor: () => {
    const items = useRun((s) => SETUP_ITEMS.every((i) => s.placed[i]));
    const deep = useRun((s) => s.tubeDeep);
    const lit = useRun((s) => (s.hudTick >= 0 ? s.lab.state.gen.flame !== 'off' : false));
    if (!items) return 'wait.setup';
    if (!deep) return 'wait.tube';
    return lit ? null : 'wait.burner';
  },
  beforeNext: async () => {
    const lab = useRun.getState().lab;
    lab.setSupports(true);
    lab.setScreen(true);
    return true;
  },
  autoFill: () => {
    useRun.setState({
      placed: Object.fromEntries(SETUP_ITEMS.map((k) => [k, true])) as Record<SetupItem, boolean>,
      tubeDeep: true,
    });
    lightBurner();
  },
  Panel,
};
