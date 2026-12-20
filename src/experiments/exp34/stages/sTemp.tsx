import type { StageModule } from '../../../engine/stages';
import { touch, useRun } from '../run';
import { currentTrial, doneReadings, patchTrial, useGame } from '../game';
import { useExpT } from '../i18n';
import { PlugBox } from '../../../ui/circuit';
import { COILS, setPlug } from '../actions';
import { rTheta } from '../../../sim/alphaCalc';
import { boxFor, coolTo, heatTo, HOLD_S, wait } from '../../../sim/alphaProcedure';
import { tempStatus } from '../bath';
import { BathControls, BathReadout } from './bathControls';

/** Rθ from the last balance, Ω (the box near it puts the next balance near the middle). */
export function lastRtheta(): number | null {
  const r = doneReadings();
  const last = r[r.length - 1];
  return last?.l ? rTheta(last.R, last.l.value) : null;
}

/** What this point asks: the room, heat to t, go past the top, or cool to t. */
function TargetLine() {
  const et = useExpT();
  const t = useGame((g) => currentTrial(g));
  const n = useGame((g) => g.readings.trials.length);
  useRun((s) => s.hudTick);
  const st = tempStatus();
  let key: string;
  if (t.target === null) key = 'temp.room';
  else if (t.dir === 'up') key = 'temp.heatTo';
  else if (!st.wentAbove && n > 1) key = 'temp.overTop';
  else key = 'temp.coolTo';
  return (
    <div className="temp-target" data-testid="temp-target">
      <p className="big-value">
        {t.target === null ? 'θR' : `${t.target} °C`} {t.dir === 'up' ? '↑' : '↓'}
      </p>
      <p>{et(key as 'temp.room', { t: t.target ?? 0 })}</p>
      {st.there && (
        <p data-testid="temp-there">
          <span className="done-tag" aria-hidden>
            ✓
          </span>{' '}
          {et('temp.there')}
        </p>
      )}
    </div>
  );
}

function Panel() {
  const et = useExpT();
  useRun((s) => s.ver);
  const R = useRun.getState().lab.boxR();
  const out = useRun.getState().lab.state.plugsOut.slice();
  const last = lastRtheta();
  return (
    <div className="temp-panel stack">
      <TargetLine />
      <BathReadout />
      <BathControls speedOk />
      <div className="card box-card">
        <p className="big-value" data-testid="box-R">
          R = {R.toFixed(0)} Ω
        </p>
        <p className="muted small">
          {last === null ? et('temp.boxFirst') : et('temp.boxNext', { r: last.toFixed(1) })}
        </p>
        <PlugBox
          coils={COILS}
          out={out}
          onToggle={(i, o) => setPlug(i, o)}
          outWord={et('setR.out')}
          inWord={et('setR.in')}
        />
      </div>
    </div>
  );
}

export const tempStage: StageModule = {
  id: 'temp',
  camera: 'bath',
  titleKey: 'stage.temp.title',
  instrKey: 'stage.temp.instr',
  hintKey: 'stage.temp.hint',
  useWaitingFor: () => {
    useRun((s) => s.hudTick);
    useRun((s) => s.ver);
    const st = tempStatus();
    if (useRun.getState().lab.boxR() <= 0) return 'wait.setR';
    return st.there ? null : { key: 'wait.temp', vars: { t: st.target ?? 0 } };
  },
  beforeNext: async () => {
    useRun.setState({ speed: 1 });
    patchTrial({ R: useRun.getState().lab.boxR() });
    return true;
  },
  autoFill: () => {
    const lab = useRun.getState().lab;
    const t = currentTrial(useGame.getState());
    const n = useGame.getState().readings.trials.length;
    // the box near the last Rθ (the first time a coarse guess of 100 Ω)
    const last = lastRtheta();
    lab.setBoxTo(boxFor(last ?? 100));
    if (t.target !== null) {
      if (t.dir === 'up') heatTo(lab, t.target);
      else {
        if (
          n > 1 &&
          currentTrial(useGame.getState()).target ===
            useGame.getState().readings.trials[n - 2]?.target
        ) {
          // the top: a little past it first, so the reading is taken on the way down
          lab.setFlame('high');
          for (let i = 0; i < 2000 && lab.bath.thermo < t.target + 2; i++) wait(lab, 1);
        }
        useRun.setState({ wentAbove: true });
        coolTo(lab, t.target);
      }
      wait(lab, HOLD_S);
    } else if (last === null) {
      // θR: find where 100 Ω balances, then put the box near the coil
      lab.setBoxTo(100);
      const b = lab.formulaBalance();
      lab.setBoxTo(boxFor(rTheta(100, b)));
    }
    useRun.setState({ stirOn: true });
    patchTrial({ R: lab.boxR() });
    touch();
  },
  Panel,
};
