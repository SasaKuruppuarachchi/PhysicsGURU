import type { StageModule } from '../../../engine/stages';
import { coolToFilm } from '../../../sim/dewProcedure';
import { useRun } from '../run';
import { askConfirm, currentTrial, patchTrial, useGame } from '../game';
import { useExpT } from '../i18n';
import { submitReading } from '../readings';
import { trueReading } from '../truth';
import { ThermoLook, ThermoReadingButton, openThermoReading } from '../ui/ReadingPad';
import { WallsLook } from '../ui/WallsLook';
import { StirAndSpeed } from './stir';
import { resetMeltWatch } from '../driver';

function askIfPractice(key: string): Promise<boolean> {
  return useGame.getState().mode === 'practice' ? askConfirm(key) : Promise.resolve(true);
}

async function addPiece(): Promise<void> {
  const run = useRun.getState();
  if (run.piece !== null) return;
  // the sheet: one small piece at a time, the next only when the last has melted
  if (run.lab.lastPieceLeft() && !(await askIfPractice('cool.confirmFast'))) return;
  useRun.setState({ piece: 0 });
}

async function readT2(): Promise<void> {
  useRun.setState({ look: 'none' });
  openThermoReading('T2');
}

function AutoIce() {
  const et = useExpT();
  const on = useRun((s) => s.autoIce);
  return (
    <button
      className={`btn${on ? ' primary' : ''}`}
      aria-pressed={on}
      data-testid="auto-ice"
      onClick={() => useRun.setState({ autoIce: !on })}
    >
      {on ? '✓ ' : ''}🔁 {et('cool.autoIce')}
    </button>
  );
}

function Panel() {
  const et = useExpT();
  const trial = useGame((s) => currentTrial(s));
  const n = useGame((s) => s.readings.trials.length);
  useRun((s) => s.hudTick);
  const carrying = useRun((s) => s.piece !== null);
  const lab = useRun.getState().lab;
  const pieces = lab.state.log.piecesAdded + (carrying ? 1 : 0);
  const melting = lab.state.pieces.length > 0;
  return (
    <div className="stack">
      {n > 1 && <p className="muted">{et('trial.again', { n })}</p>}
      <p data-testid="ice-status" aria-live="polite">
        {et('cool.count', { n: pieces })} ·{' '}
        {melting || carrying
          ? et('cool.melting')
          : pieces > 0
            ? et('cool.allMelted')
            : et('cool.none')}
      </p>
      {!trial.T2 && (
        <button
          className="btn primary"
          data-testid="add-piece"
          disabled={carrying}
          onClick={() => void addPiece()}
        >
          🧊 {et('cool.add')}
        </button>
      )}
      {!trial.T2 && pieces > 0 && <AutoIce />}
      <WallsLook />
      <ThermoLook />
      <div className="row">
        <StirAndSpeed speedOk={!carrying} />
      </div>
      {trial.T2 ? (
        <p data-testid="T2-done">T₂ = {trial.T2.value.toFixed(1)} °C ✓</p>
      ) : (
        pieces > 0 && <ThermoReadingButton label={et('cool.readT2')} onRead={() => void readT2()} />
      )}
    </div>
  );
}

export const coolStage: StageModule = {
  id: 'cool',
  camera: 'cool',
  titleKey: 'stage.cool.title',
  instrKey: 'stage.cool.instr',
  hintKey: 'stage.cool.hint',
  enter: () => {
    useRun.setState({ thermoIn: true, piece: null });
    resetMeltWatch();
  },
  useWaitingFor: () => {
    const t = useGame((s) => currentTrial(s));
    useRun((s) => s.hudTick);
    if (t.T2) return null;
    return useRun.getState().lab.state.log.piecesAdded > 0 ? 'wait.T2' : 'wait.ice';
  },
  beforeNext: async () => {
    useRun.setState({ speed: 1, piece: null, look: 'none' });
    patchTrial({ pieces: useRun.getState().lab.state.log.piecesAdded });
    return true;
  },
  autoFill: () => {
    const lab = useRun.getState().lab;
    useRun.setState({ thermoIn: true });
    coolToFilm(lab);
    patchTrial({ pieces: lab.state.log.piecesAdded });
    submitReading({ kind: 'thermo', purpose: 'T2' }, trueReading(lab, true));
  },
  Panel,
};
