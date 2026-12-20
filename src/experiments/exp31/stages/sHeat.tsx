/** The occasion: steam through the chamber, the steady state, the four readings, the collection. */
import type { StageModule } from '../../../engine/stages';
import { useRun } from '../run';
import { askConfirm, currentTrial, useGame } from '../game';
import { useExpT } from '../i18n';
import { CONFIG } from '../content';
import { advanceSim } from '../driver';
import { allThermoRead, submitReading } from '../readings';
import { THERMO_IDS } from '../../../sim/searleLab';
import { stopwatchTruth, trueReading } from '../truth';
import {
  bump,
  ChamberStatus,
  FlameControls,
  HeadControl,
  setHead,
  SupplyToggle,
  TimeSpeed,
} from './controls';

const MAX_S = 4 * 3600;

export const steamStage: StageModule = {
  id: 'steam',
  camera: 'generator',
  titleKey: 'stage.steam.title',
  instrKey: 'stage.steam.instr',
  hintKey: 'stage.steam.hint',
  useWaitingFor: () => {
    const venting = useRun((s) => (s.hudTick >= 0 ? s.lab.venting : false));
    return venting ? null : 'wait.vent';
  },
  autoFill: () => {
    const lab = useRun.getState().lab;
    for (let s = 0; s < MAX_S && !lab.venting; s += 10) advanceSim(10);
  },
  Panel: () => (
    <div className="stack">
      <ChamberStatus />
      <FlameControls />
      <TimeSpeed />
    </div>
  ),
};

/** The head suggested for this occasion. */
function suggestedHead(): number {
  const n = useGame.getState().readings.trials.length;
  return CONFIG.heads[(n - 1) % CONFIG.heads.length]!;
}

export const steadyStage: StageModule = {
  id: 'steady',
  camera: 'rod',
  titleKey: 'stage.steady.title',
  instrKey: 'stage.steady.instr',
  hintKey: 'stage.steady.hint',
  useWaitingFor: () => {
    const steady = useRun((s) => (s.hudTick >= 0 ? s.lab.steady : false));
    const exam = useGame((s) => s.mode === 'exam');
    // exam mode lets the student read too early; the readings show it later
    return steady || exam ? null : 'wait.steady';
  },
  autoFill: () => {
    const lab = useRun.getState().lab;
    setHead(suggestedHead());
    advanceSim(60);
    for (let s = 0; s < MAX_S && !lab.steady; s += 5) advanceSim(5);
    advanceSim(60);
  },
  Panel: () => (
    <div className="stack">
      <HeadControl />
      <TimeSpeed />
      <ChamberStatus />
    </div>
  ),
};

export const readStage: StageModule = {
  id: 'read',
  camera: 'rod',
  titleKey: 'stage.read.title',
  instrKey: 'stage.read.instr',
  hintKey: 'stage.read.hint',
  useWaitingFor: () => {
    const left = useGame((s) => {
      const t = currentTrial(s);
      return [t.theta1, t.theta2, t.theta3, t.theta4].filter((x) => x === null).length;
    });
    return left === 0 ? null : { key: 'wait.read', vars: { n: left } };
  },
  autoFill: () => {
    const lab = useRun.getState().lab;
    for (const id of THERMO_IDS) {
      if (allThermoRead()) break;
      submitReading({ kind: 'thermo', which: id }, trueReading(lab, id));
    }
  },
  Panel: () => <ReadNote />,
};

function ReadNote() {
  const et = useExpT();
  return <p className="muted">{et('read.note')}</p>;
}

/** Swing the outlet over the beaker and start the stopwatch together (sheet step 5). */
export function startCollecting(): void {
  useRun.getState().lab.startCollecting();
  bump();
}

/** Stop the stopwatch and swing the outlet away (practice asks first when far too short). */
export async function stopCollecting(ask = true): Promise<boolean> {
  const lab = useRun.getState().lab;
  const short = lab.elapsed < CONFIG.collectS - CONFIG.collectTol;
  if (ask && short && useGame.getState().mode === 'practice') {
    const sure = await askConfirm('collect.shortAsk');
    if (!sure) return false;
  }
  lab.stopCollecting();
  useRun.setState({ speed: 1 });
  bump();
  return true;
}

function CollectPanel() {
  const et = useExpT();
  useRun((s) => s.hudTick);
  const lab = useRun.getState().lab;
  const sw = lab.state.stopwatch;
  const t = useGame((s) => currentTrial(s).t);
  const busy = useGame((s) => s.reading !== null);
  const started = sw.startedAt !== null;
  const stopped = sw.stoppedAt !== null;
  return (
    <div className="stack">
      <div className="row collect-row">
        {!started && (
          <button className="btn primary big" data-testid="collect-start" onClick={startCollecting}>
            ⏱ {et('collect.start')}
          </button>
        )}
        {started && !stopped && (
          <button
            className="btn primary big"
            data-testid="collect-stop"
            onClick={() => void stopCollecting()}
          >
            ⏹ {et('collect.stop')}
          </button>
        )}
        {stopped &&
          (t ? (
            <p data-testid="t-done">
              <span className="done-tag" aria-hidden>
                ✓
              </span>{' '}
              t = {t.value.toFixed(1)} s
            </p>
          ) : (
            <button
              className="btn primary"
              data-testid="enter-t"
              disabled={busy}
              onClick={() => useGame.setState({ reading: { kind: 'time' } })}
            >
              ⏱ {et('collect.enterT')}
            </button>
          ))}
      </div>
      {started && !stopped && (
        <p className="muted small" data-testid="collect-aim">
          {et('collect.aim', { s: CONFIG.collectS })}
        </p>
      )}
      <SupplyToggle />
      {started && !stopped && <TimeSpeed />}
    </div>
  );
}

export const collectStage: StageModule = {
  id: 'collect',
  camera: 'beaker',
  titleKey: 'stage.collect.title',
  instrKey: 'stage.collect.instr',
  hintKey: 'stage.collect.hint',
  useWaitingFor: () => {
    const phase = useRun((s) => {
      const sw = s.hudTick >= 0 ? s.lab.state.stopwatch : null;
      if (!sw || sw.startedAt === null) return 'start';
      return sw.stoppedAt === null ? 'stop' : 'done';
    });
    const t = useGame((s) => currentTrial(s).t !== null);
    if (phase === 'start') return 'wait.collectStart';
    if (phase === 'stop') return 'wait.collectStop';
    return t ? null : 'wait.t';
  },
  autoFill: () => {
    const lab = useRun.getState().lab;
    if (lab.state.stopwatch.startedAt === null) startCollecting();
    if (lab.state.stopwatch.stoppedAt === null) {
      advanceSim(Math.max(0, CONFIG.collectS - lab.elapsed));
      void stopCollecting(false);
    }
    if (!currentTrial().t) submitReading({ kind: 'time' }, stopwatchTruth(lab));
  },
  Panel: CollectPanel,
};
