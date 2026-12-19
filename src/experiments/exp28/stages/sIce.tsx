import type { StageModule } from '../../../engine/stages';
import { addIceToward, meltToLowest } from '../../../sim/iceProcedure';
import { HoldButton } from '../../../ui/controls';
import { NO_PIECE, useRun } from '../run';
import { askConfirm, currentTrial, patchTrial, useGame } from '../game';
import { CONFIG } from '../content';
import { useExpT } from '../i18n';
import { submitReading } from '../readings';
import { thermoTemp, trueReading } from '../truth';
import { offTarget, theta2Target } from '../targets';
import { blotPiece, startLowering, stopLowering, takePiece } from '../pieces';
import { ThermoLook, ThermoReadingButton, openThermoReading } from '../ui/ReadingPad';
import { StirAndSpeed } from './stir';
import { resetMeltWatch } from '../driver';

/** how far below the room the θ₂ target is, °C */
function belowBy(target: number): string {
  const room = useGame.getState().readings.room;
  return room ? (room.value - target).toFixed(1) : String(CONFIG.endBelow);
}

async function take(): Promise<void> {
  const lab = useRun.getState().lab;
  // the sheet: add the next piece once the one before has melted
  if (lab.lastPieceLeft() && !(await askConfirmIfPractice('ice.confirmFast'))) return;
  takePiece();
}

async function readTheta2(): Promise<void> {
  const lab = useRun.getState().lab;
  if (lab.iceMass > CONFIG.earlyIce && !(await askConfirmIfPractice('ice.confirmEarly'))) return;
  // the same tolerance as for θ₁, said the way the student is off
  const off = offTarget(thermoTemp(lab, useRun.getState().thermoIn), theta2Target());
  if (off && !(await askConfirmIfPractice(off === 'high' ? 'ice.confirmHigh' : 'ice.confirmLow')))
    return;
  openThermoReading('theta2');
}

function askConfirmIfPractice(key: string): Promise<boolean> {
  return useGame.getState().mode === 'practice' ? askConfirm(key) : Promise.resolve(true);
}

function PieceControls() {
  const et = useExpT();
  const held = useRun((s) => s.held);
  const lowering = useRun((s) => s.lowering);
  const practice = useGame((s) => s.mode === 'practice');
  if (held.phase === 'none')
    return (
      <button className="btn primary" data-testid="take-piece" onClick={() => void take()}>
        🧊 {et('ice.take')}
      </button>
    );
  const cm = (held.height * 100).toFixed(1);
  const close = held.height <= 0.01;
  return (
    <div className="stack">
      <div className="row">
        <button
          className="btn"
          data-testid="blot-piece"
          disabled={held.blotted || held.phase === 'above' || held.phase === 'lowering'}
          onClick={blotPiece}
        >
          {held.blotted ? `✓ ${et('ice.blotted')}` : `🧻 ${et('ice.blot')}`}
        </button>
        <HoldButton
          className={'primary' + (lowering ? ' active' : '')}
          testId="lower-piece"
          onDown={startLowering}
          onUp={stopLowering}
        >
          ⬇ {et('ice.lower')}
        </HoldButton>
      </div>
      {held.phase === 'lowering' && (
        <p data-testid="piece-height">
          {et('ice.height', { cm })}
          {practice && close && <strong> · ✓ {et('ice.heightOk')}</strong>}
        </p>
      )}
    </div>
  );
}

function Panel() {
  const et = useExpT();
  const practice = useGame((s) => s.mode === 'practice');
  const trial = useGame((s) => currentTrial(s));
  useRun((s) => s.hudTick);
  const held = useRun((s) => s.held.phase !== 'none');
  const lab = useRun.getState().lab;
  const melting = lab.state.pieces.length > 0;
  const target = theta2Target();
  return (
    <div className="stack">
      {practice && target !== null && (
        <p className="muted" data-testid="theta2-target">
          {et('ice.target', { t: target.toFixed(1), d: belowBy(target) })}
        </p>
      )}
      <p data-testid="ice-status" aria-live="polite">
        {et('ice.count', { n: trial.pieces })} ·{' '}
        {melting ? et('ice.melting') : trial.pieces > 0 ? et('ice.allMelted') : et('ice.none')}
      </p>
      <ThermoLook />
      {!trial.theta2 && <PieceControls />}
      <div className="row">
        <StirAndSpeed speedOk={!held} />
      </div>
      {trial.theta2 ? (
        <p data-testid="theta2-done">θ₂ = {trial.theta2.value.toFixed(1)} °C ✓</p>
      ) : (
        trial.pieces > 0 &&
        !held && (
          <ThermoReadingButton label={et('ice.readTheta2')} onRead={() => void readTheta2()} />
        )
      )}
    </div>
  );
}

export const iceStage: StageModule = {
  id: 'ice',
  camera: 'ice',
  titleKey: 'stage.ice.title',
  instrKey: 'stage.ice.instr',
  hintKey: 'stage.ice.hint',
  enter: () => {
    useRun.setState({ calorimeterAt: 'supports', thermoIn: true });
    resetMeltWatch();
  },
  useWaitingFor: () => {
    const t = useGame((s) => currentTrial(s));
    if (t.theta2) return null;
    return t.pieces > 0 ? 'wait.theta2' : 'wait.ice';
  },
  beforeNext: async () => {
    useRun.setState({ speed: 1, stirUntil: -1, held: NO_PIECE, lowering: false });
    return true;
  },
  autoFill: () => {
    const run = useRun.getState();
    const lab = run.lab;
    useRun.setState({ thermoIn: true });
    addIceToward(lab, lab.hidden.roomTemp - CONFIG.endBelow, {
      blot: true,
      releaseHeight: 0,
      waitForMelt: true,
      every: 2,
    });
    meltToLowest(lab);
    patchTrial({ pieces: lab.state.log.piecesAdded });
    submitReading({ kind: 'thermo', purpose: 'theta2' }, trueReading(lab, true));
  },
  Panel,
};
