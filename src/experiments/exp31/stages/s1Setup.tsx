import type { StageModule } from '../../../engine/stages';
import { useRun } from '../run';
import { addMistake, useGame } from '../game';
import { SETUP_ITEMS, type SetupItem } from '../scene/layout';
import { MoveIcon } from '../../../ui/icons';
import { useExpT, type Exp31Key } from '../i18n';
import { CONFIG } from '../content';
import { bump } from './controls';

/** Needed before the burner is lit (the mercury is a step the student may forget). */
const REQUIRED: SetupItem[] = ['tank', 'beaker', 'thermo12', 'thermo34'];

function tried(what: string): void {
  const g = useGame.getState();
  if (!g.setupTried.includes(what)) useGame.setState({ setupTried: [...g.setupTried, what] });
}

/**
 * One setup action. Thermometers 1 and 2 go into mercury in the rod's holes (sheet note 1):
 * without it practice refuses; exam mode lets it happen, and the readings show it later.
 */
export function placeItem(item: SetupItem): boolean {
  const run = useRun.getState();
  const lab = run.lab;
  if (run.placed[item]) return true;
  if (item === 'mercury' && run.placed.thermo12) return false;
  if (item === 'thermo12' && !run.placed.mercury) {
    tried('noMercury');
    if (useGame.getState().mode === 'practice') {
      addMistake('wrong_placement');
      useGame.setState({ feedback: { key: 'setup.needMercury', tone: 'warn' } });
      return false;
    }
  }
  if (item === 'mercury') lab.setMercury(true);
  if (item === 'tank') {
    // the constant-level tank filled and overflowing, water through the coil
    lab.setSupply(true);
    lab.setWater(true);
    lab.setHead(CONFIG.heads[0]!);
  }
  useRun.setState({ placed: { ...run.placed, [item]: true } });
  useGame.setState({ feedback: null });
  bump();
  return true;
}

/** Light the generator's burner on a gentle flame (then measure the rod while it heats). */
export function lightBurner(): boolean {
  const run = useRun.getState();
  if (!REQUIRED.every((i) => run.placed[i])) return false;
  run.lab.setFlame('gentle');
  bump();
  return true;
}

function Panel() {
  const et = useExpT();
  const placed = useRun((s) => s.placed);
  const lit = useRun((s) => (s.hudTick >= 0 ? s.lab.state.gen.flame !== 'off' : false));
  const ready = REQUIRED.every((i) => placed[i]);
  return (
    <div className="stack">
      <ul className="item-list">
        {SETUP_ITEMS.map((item) => {
          const skipped = item === 'mercury' && !placed.mercury && placed.thermo12;
          return (
            <li key={item}>
              <span>{et(`item.${item}` as Exp31Key)}</span>
              {placed[item] ? (
                <span className="done-tag" role="img" aria-label={et('setup.placed')}>
                  ✓
                </span>
              ) : skipped ? (
                <span className="muted small" data-testid="mercury-late">
                  {et('setup.tooLate')}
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
          );
        })}
      </ul>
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
          disabled={!ready}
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
  // five items and the burner: half way up, so "Light the burner" is in view (round 12)
  sheet: 'mid',
  titleKey: 'stage.setup.title',
  instrKey: 'stage.setup.instr',
  hintKey: 'stage.setup.hint',
  useWaitingFor: () => {
    const items = useRun((s) => REQUIRED.every((i) => s.placed[i]));
    const lit = useRun((s) => (s.hudTick >= 0 ? s.lab.state.gen.flame !== 'off' : false));
    if (!items) return 'wait.setup';
    return lit ? null : 'wait.burner';
  },
  autoFill: () => {
    for (const item of SETUP_ITEMS) placeItem(item);
    lightBurner();
  },
  Panel,
};
