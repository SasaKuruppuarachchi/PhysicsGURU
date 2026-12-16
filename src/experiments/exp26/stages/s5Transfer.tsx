import { useEffect, useRef, useState } from 'react';
import type { StageModule } from '../../../engine/stages';
import { PARAMS } from '../../../sim/params';
import { useRun } from '../run';
import { addMistake, useGame } from '../game';
import { useExpT } from '../i18n';
import { HoldButton } from '../../../ui/controls';
import { ThermoLook, ThermoReadingButton } from '../ui/ReadingPad';
import { submitReading } from '../readings';
import { trueReading } from '../truth';
import { confirmIfPractice, redoFrom } from '../flow';

/** Real-time state of a hold on the stopper (module-level: one transfer per attempt). */
const hold = { startReal: 0, tOpen: 0, active: false };

function startStopwatch() {
  const run = useRun.getState();
  if (run.stopwatchStart !== null) return;
  const t = hold.active
    ? hold.tOpen + (performance.now() - hold.startReal) / 1000
    : run.lab.state.t;
  useRun.setState({ stopwatchStart: t });
}

/** Finish the transfer in the simulation (also used by auto-fill). */
export function completeTransfer(duration: number, tOpen: number): void {
  const run = useRun.getState();
  const r = run.lab.transfer(duration);
  const g = useGame.getState();
  const offset =
    run.stopwatchStart === null ? null : Math.round((run.stopwatchStart - tOpen) * 100) / 100;
  useGame.setState({
    procedure: {
      ...g.procedure,
      transferDuration: Math.round(duration * 100) / 100,
      stopwatchOffset: offset,
    },
    feedback: r.spilled
      ? { key: 'transfer.spilled', tone: 'warn' }
      : r.splashed
        ? { key: 'transfer.splashed', tone: 'warn' }
        : { key: 'transfer.done', tone: 'ok' },
  });
  useRun.setState({
    running: true,
    splashCount: run.splashCount + (r.splashed || r.spilled ? 1 : 0),
  });
}

function Panel() {
  const et = useExpT();
  const thetaR = useGame((s) => s.readings.thetaR);
  const lidOpen = useRun((s) => s.lidOpen);
  const watch = useRun((s) => s.stopwatchStart);
  const where = useRun((s) => s.pieces.where);
  const cutHeater = useRun((s) => s.cut.heater);
  const practice = useGame((s) => s.mode === 'practice');
  const spilled = useRun((s) => s.pieces.where === 'calorimeter' && s.lab.state.spilledMass > 0);
  const [holding, setHolding] = useState(false);
  const raf = useRef(0);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const animatePieces = (from: number, to: number, ms: number, done?: () => void) => {
    const t0 = performance.now();
    const tick = () => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      useRun.setState({ pieces: { where: 'falling', progress: from + (to - from) * k } });
      if (k < 1) raf.current = requestAnimationFrame(tick);
      else done?.();
    };
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(tick);
  };

  if (!thetaR) {
    return (
      <ThermoReadingButton which="calorimeter" purpose="thetaR" label={et('transfer.readThetaR')} />
    );
  }
  return (
    <div className="stack">
      {spilled && (
        <div className="stack" data-testid="spilled-help">
          <p>{et(practice ? 'transfer.spilledPractice' : 'transfer.spilledExam')}</p>
          {practice && (
            <button
              className="btn primary"
              data-testid="redo-water"
              onClick={() =>
                void confirmIfPractice('transfer.redoConfirm').then((yes) => {
                  if (yes) redoFrom('m2');
                })
              }
            >
              ↺ {et('transfer.redoWater')}
            </button>
          )}
        </div>
      )}
      <ThermoLook which="calorimeter" />
      <p>{et('transfer.thetaR', { t: thetaR.value.toFixed(1) })}</p>
      {!lidOpen && where === 'heater' && (
        <button
          className="btn"
          data-testid="lid-off"
          // ready to release: show both cross-sections (the eye buttons turn them off)
          onClick={() =>
            useRun.setState({ lidOpen: true, cut: { heater: true, calorimeter: true } })
          }
        >
          {et('transfer.lidOff')}
        </button>
      )}
      {lidOpen && where === 'heater' && cutHeater && (
        <p className="hint">{et('transfer.cutawayHelp')}</p>
      )}
      {lidOpen && where !== 'calorimeter' && (
        <>
          <p className="muted">{et('transfer.holdHelp')}</p>
          <div className="row two">
            <button
              className={'btn' + (watch !== null ? ' selected' : '')}
              data-testid="start-stopwatch"
              onClick={startStopwatch}
              disabled={watch !== null}
            >
              {et('transfer.startWatch')}
            </button>
            <HoldButton
              className={'primary' + (holding ? ' active' : '')}
              testId="hold-stopper"
              disabled={where !== 'heater'}
              onDown={() => {
                const run = useRun.getState();
                hold.active = true;
                hold.startReal = performance.now();
                hold.tOpen = run.lab.state.t;
                useRun.setState({ running: false, stopperOpen: 1 });
                setHolding(true);
                animatePieces(0, 0.75, 1500);
              }}
              onUp={(ms) => {
                hold.active = false;
                setHolding(false);
                const duration = Math.max(0.2, ms / 1000);
                completeTransfer(duration, hold.tOpen);
                const p = useRun.getState().pieces.progress;
                animatePieces(p, 1, 450, () =>
                  useRun.setState({ pieces: { where: 'calorimeter', progress: 1 } }),
                );
              }}
            >
              {et('transfer.hold')}
            </HoldButton>
          </div>
        </>
      )}
    </div>
  );
}

export const transferStage: StageModule = {
  id: 'transfer',
  camera: 'transfer',
  titleKey: 'stage.transfer.title',
  instrKey: 'stage.transfer.instr',
  hintKey: 'stage.transfer.hint',
  enter: () => useRun.setState({ speed: 1, calorimeterAt: 'stand' }),
  useWaitingFor: () => {
    const inCal = useRun((s) => s.pieces.where === 'calorimeter');
    const watch = useRun((s) => s.stopwatchStart !== null);
    const read = useGame((s) => s.readings.thetaR !== null);
    if (!read) return 'wait.thetaR';
    if (!inCal) return 'wait.transfer';
    return watch ? null : 'wait.stopwatch';
  },
  beforeNext: async () => {
    const off = useGame.getState().procedure.stopwatchOffset;
    const run = useRun.getState();
    const tOpen = run.lab.state.transferT ?? 0;
    const offset = off ?? (run.stopwatchStart ?? tOpen) - tOpen;
    if (Math.abs(offset) > PARAMS.lateStopwatchS) addMistake('late_stopwatch', offset);
    if (off === null)
      useGame.setState({
        procedure: {
          ...useGame.getState().procedure,
          stopwatchOffset: Math.round(offset * 100) / 100,
        },
      });
    return true;
  },
  autoFill: () => {
    const run = useRun.getState();
    if (run.pieces.where === 'calorimeter') return; // already transferred by hand
    submitReading(
      { kind: 'thermo', which: 'calorimeter', purpose: 'thetaR' },
      trueReading(run.lab, 'calorimeter'),
    );
    const tOpen = run.lab.state.t;
    useRun.setState({ lidOpen: true, stopwatchStart: tOpen, stopperOpen: 1 });
    completeTransfer(1.0, tOpen);
    useRun.setState({ pieces: { where: 'calorimeter', progress: 1 } });
  },
  Panel,
};
