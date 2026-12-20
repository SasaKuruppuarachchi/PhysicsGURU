import type { StageModule } from '../../../engine/stages';
import { touch, useRun } from '../run';
import { currentTrial, useGame } from '../game';
import { useExpT, type Exp25Key } from '../i18n';
import { CONFIG } from '../content';
import { coolTo, heatTo, HOLD_S, wait } from '../../../sim/gasProcedure';
import { tempStatus } from '../bath';
import { BathControls, BathReadout } from './bathControls';
import { LimbControls } from './LimbControls';
import { formatClock } from '../../../ui/controls';

/** The temperature has been held long enough (the room point needs no hold). */
export function heldEnough(): boolean {
  const st = tempStatus();
  return st.target === null || (st.there && useRun.getState().heldS >= CONFIG.holdS);
}

/** What this point asks: the room, heat to t, go past the top, or cool to t. */
function TargetLine() {
  const et = useExpT();
  const t = useGame((g) => currentTrial(g));
  const n = useGame((g) => g.readings.trials.length);
  useRun((s) => s.hudTick);
  const held = useRun((s) => s.heldS);
  const st = tempStatus();
  let key: string;
  if (t.target === null) key = 'temp.room';
  else if (t.dir === 'up') key = 'temp.heatTo';
  else if (!st.wentAbove && n > 1) key = 'temp.overTop';
  else key = 'temp.coolTo';
  const lab = useRun.getState().lab;
  const flame = lab.bath.flame;
  // said in the panel (it stays), not only in a passing notice
  let warn: Exp25Key | null = null;
  if (t.target !== null && t.dir === 'up') {
    if (st.thermo > t.target + CONFIG.targetBand) warn = 'temp.tooHot';
    else if (flame === 'high' && st.thermo >= t.target - CONFIG.targetBand - 2)
      warn = 'temp.holdNow';
  } else if (t.target !== null && t.dir === 'down' && st.wentAbove) {
    if (st.thermo < t.target - CONFIG.targetBand) warn = 'temp.tooCold';
    else if (flame === 'off' && st.thermo <= t.target + CONFIG.targetBand + 1)
      warn = 'temp.holdDown';
  }
  const stirWarn = flame === 'high' && !lab.stirring;
  const done = heldEnough();
  const holding = t.target !== null && st.near && st.steady && !done;
  return (
    <div className="temp-target" data-testid="temp-target">
      <p className="big-value">
        {t.target === null ? 'θR' : `${t.target} °C`} {t.dir === 'up' ? '↑' : '↓'}
      </p>
      <p>{et(key as 'temp.room', { t: t.target ?? 0 })}</p>
      {done ? (
        <p data-testid="temp-there">
          <span className="done-tag" aria-hidden>
            ✓
          </span>{' '}
          {et(t.target === null ? 'temp.roomThere' : 'temp.there')}
        </p>
      ) : holding ? (
        <div data-testid="temp-holding" role="status">
          <p>
            ⏱ {et('temp.holding')} {formatClock(held)} / {formatClock(CONFIG.holdS)}
          </p>
          <div className="hold-bar" aria-hidden>
            <div style={{ width: `${Math.min(100, (held / CONFIG.holdS) * 100)}%` }} />
          </div>
        </div>
      ) : (
        warn && (
          <p className="bath-warn" data-testid="temp-warn" role="status">
            ⚠️ {et(warn, { t: t.target ?? 0 })}
          </p>
        )
      )}
      {stirWarn && (
        <p className="bath-warn" data-testid="stir-warn" role="status">
          🥄 {et('bath.stirNow')}
        </p>
      )}
    </div>
  );
}

/** While the bath cools the gas shrinks and the mercury climbs C: say so, with the way to go. */
function CoolingMark() {
  const et = useExpT();
  useRun((s) => s.hudTick);
  useRun((s) => s.ver);
  const off = useRun.getState().lab.offMark();
  if (off <= CONFIG.coolingMarkWarnMm) return null;
  return (
    <p className="bath-warn" data-testid="cooling-mark" role="status">
      ⬆️ {et('temp.lowerM', { d: off.toFixed(0) })}
    </p>
  );
}

function Panel() {
  const t = useGame((g) => currentTrial(g));
  return (
    <div className="temp-panel stack">
      <TargetLine />
      <BathReadout />
      <BathControls speedOk={t.target !== null} />
      {t.dir === 'down' && <CoolingMark />}
      {t.dir === 'down' && <LimbControls compact />}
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
    if (heldEnough()) return null;
    if (st.there) return 'wait.hold';
    return { key: 'wait.temp', vars: { t: st.target ?? 0 } };
  },
  beforeNext: async () => {
    useRun.setState({ speed: 1 });
    return true;
  },
  autoFill: () => {
    const lab = useRun.getState().lab;
    const t = currentTrial(useGame.getState());
    const n = useGame.getState().readings.trials.length;
    if (t.target !== null) {
      if (t.dir === 'up') heatTo(lab, t.target);
      else {
        if (n > 1 && t.target === useGame.getState().readings.trials[n - 2]?.target) {
          // the top: a little past it first, so the reading is taken on the way down
          lab.setFlame('high');
          for (let i = 0; i < 2000 && lab.bath.thermo < t.target + 2; i++) {
            wait(lab, 1);
            if (lab.offMark() < -20) lab.setLimb(lab.limbForMark());
          }
        }
        useRun.setState({ wentAbove: true });
        coolTo(lab, t.target);
      }
      wait(lab, HOLD_S);
      useRun.setState({ heldS: Math.max(CONFIG.holdS, HOLD_S) });
    }
    useRun.setState({ stirOn: true });
    touch();
  },
  Panel,
};
