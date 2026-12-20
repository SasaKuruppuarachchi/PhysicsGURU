/**
 * One cooling run (water, then the liquid): pour hot to the mark, lid on, stir gently, the fan
 * on, start the stopwatch, and read θ every half minute until 35 °C. After the student's own
 * first readings the lab partner may take over, so the long tail of the curve is watched at
 * speed rather than typed.
 */
import type { StageModule } from '../../../engine/stages';
import { COOL_PARAMS } from '../../../sim/coolParams';
import { HoldButton, SpeedSelect, formatClock } from '../../../ui/controls';
import { ReadingsList } from '../../../ui/ReadingsList';
import { useRun, type Speed } from '../run';
import { addMistake, patchRun, useGame } from '../game';
import { CONFIG, type RunKind } from '../content';
import { useExpT } from '../i18n';
import { advanceToMark } from '../driver';
import {
  acceptPartner,
  nextReadingT,
  openThermoReading,
  runDone,
  submitReading,
} from '../readings';
import { trueReading } from '../truth';
import { ThermoLook, ThermoReadingButton } from '../ui/ReadingPad';

const FAN_SPEEDS = [0, 1, 2, 3] as const;
const SPEEDS: readonly Speed[] = [1, 10, 30, 60];

/** the mark's depth as a share of the height */
export function markShare(): number {
  return useRun.getState().lab.hidden.markDepth / COOL_PARAMS.height;
}

/** the first reading must be this warm for the highest tangent (θ′ + h, with a margin) */
export function hotEnough(): number {
  return Math.max(...CONFIG.thetas) + CONFIG.halfRange + 1;
}

function atMarkLevel(): boolean {
  return Math.abs(useRun.getState().lab.fill - markShare()) <= CONFIG.fillTol;
}

/** Start the stopwatch; practice refuses what would spoil the comparison (with the reason). */
export function startStopwatch(kind: RunKind): boolean {
  const run = useRun.getState();
  const lab = run.lab;
  const s = lab.state;
  const practice = useGame.getState().mode === 'practice';
  const water = useGame.getState().readings.water;
  const refuse = (key: string, vars?: Record<string, string | number>) => {
    useGame.setState({ feedback: { key, tone: 'warn', vars } });
    return false;
  };
  if (s.contents === 'none') return refuse('cool.pourFirst');
  if (practice) {
    if (!atMarkLevel()) return refuse('cool.toMark');
    if (!s.lid) return refuse('cool.lidFirst');
    if (!s.stirring) return refuse('cool.stirFirst');
    if (s.fan === 0) return refuse('cool.fanFirst');
    if (kind === 'liquid' && water.fan !== null && s.fan !== water.fan)
      return refuse('cool.sameFan', { n: water.fan });
  }
  if (lab.thermometerTemp < hotEnough()) {
    if (practice) return refuse('cool.tooCool', { t: hotEnough() });
    addMistake('late_stopwatch', lab.thermometerTemp);
  }
  patchRun(kind, { fill: Math.round(lab.fill * 1000) / 1000, fan: s.fan });
  // the log counts from the start of the timing (pouring and setting up came before)
  if (s.log) {
    s.log.fanMin = s.fan;
    s.log.fanMax = s.fan;
    s.log.lidOffS = 0;
    s.log.longestStill = 0;
    s.log.stillS = 0;
  }
  useRun.setState({ stopwatchStart: s.t, atMark: false, running: true, speed: 1 });
  useGame.setState({ feedback: null });
  return true;
}

function Toggle(props: {
  on: boolean;
  label: string;
  onWord: string;
  offWord: string;
  testId: string;
  onToggle: () => void;
}) {
  return (
    <button
      className={'btn cool-toggle' + (props.on ? ' selected' : '')}
      aria-pressed={props.on}
      data-testid={props.testId}
      onClick={props.onToggle}
    >
      {props.label}: <b>{props.on ? props.onWord : props.offWord}</b>
    </button>
  );
}

function Controls({ kind }: { kind: RunKind }) {
  const et = useExpT();
  useRun((s) => s.hudTick);
  const lab = useRun.getState().lab;
  const s = lab.state;
  const started = useRun((r) => r.stopwatchStart !== null);
  const practice = useGame((g) => g.mode === 'practice');
  const setFan = (n: number) => {
    lab.setFan(n);
    if (started && practice)
      useGame.setState({ feedback: { key: 'cool.fanChanged', tone: 'warn' } });
    useRun.setState({ hudTick: s.t + 1e-6 });
  };
  return (
    <div className="stack">
      <div className="row wrap">
        <Toggle
          on={s.lid}
          label={et('cool.lid')}
          onWord={et('cool.on')}
          offWord={et('cool.off')}
          testId="lid"
          onToggle={() => lab.setLid(!s.lid)}
        />
        <Toggle
          on={s.stirring}
          label={et('cool.stir')}
          onWord={et('cool.on')}
          offWord={et('cool.off')}
          testId="stir"
          onToggle={() => lab.setStirring(!s.stirring)}
        />
      </div>
      <div className="speed" role="group" aria-label={et('cool.fan')}>
        <span className="speed-label">🌀 {et('cool.fan')}</span>
        {FAN_SPEEDS.map((n) => (
          <button
            key={n}
            className={'btn small' + (s.fan === n ? ' selected' : '')}
            aria-pressed={s.fan === n}
            data-testid={`fan-${n}`}
            onClick={() => setFan(n)}
          >
            {n === 0 ? et('cool.off') : n}
          </button>
        ))}
      </div>
      {kind === 'liquid' && <FanNote />}
    </div>
  );
}

function FanNote() {
  const et = useExpT();
  const fan = useGame((g) => g.readings.water.fan);
  return fan !== null ? <p className="muted small">{et('cool.waterFan', { n: fan })}</p> : null;
}

function Fill({ kind }: { kind: RunKind }) {
  const et = useExpT();
  useRun((s) => s.hudTick);
  const lab = useRun.getState().lab;
  const pct = Math.round(lab.fill * 100);
  const mark = Math.round(markShare() * 100);
  const ok = atMarkLevel();
  const over = lab.fill > markShare() + CONFIG.fillTol;
  return (
    <div className="stack">
      <p className="fill-line" data-testid="fill">
        {et('cool.level', { p: pct, mark })} {ok ? '✓' : over ? '⚠' : ''}
      </p>
      <div className="row">
        <HoldButton
          className="primary"
          testId="pour"
          onDown={() => useRun.setState({ pouring: true })}
          onUp={() => useRun.setState({ pouring: false })}
        >
          🫗 {et(`cool.pour.${kind}`)}
        </HoldButton>
        {over && (
          <button
            className="btn"
            data-testid="pour-out"
            onClick={() =>
              lab.pourOut(lab.densityOf(kind) * lab.area.end * COOL_PARAMS.height * 0.01)
            }
          >
            {et('cool.pourOut')}
          </button>
        )}
      </div>
    </div>
  );
}

function PartnerOffer({ kind }: { kind: RunKind }) {
  const et = useExpT();
  const n = useGame((g) => g.readings[kind].readings.length);
  const asked = useRun((s) => s.partnerAsked);
  if (asked || n < CONFIG.handReadings) return null;
  return (
    <div className="card offer" data-testid="partner-offer">
      <p>🤝 {et('cool.partnerOffer', { n })}</p>
      <div className="row">
        <button
          className="btn primary"
          data-testid="partner-yes"
          onClick={() => acceptPartner(kind)}
        >
          {et('cool.partnerYes')}
        </button>
        <button
          className="btn"
          data-testid="partner-no"
          onClick={() => useRun.setState({ partnerAsked: true })}
        >
          {et('cool.partnerNo')}
        </button>
      </div>
    </div>
  );
}

function Panel({ kind }: { kind: RunKind }) {
  const et = useExpT();
  const start = useRun((s) => s.stopwatchStart);
  const atMark = useRun((s) => s.atMark);
  const partner = useRun((s) => s.partner);
  const speed = useRun((s) => s.speed);
  const readings = useGame((g) => g.readings[kind].readings);
  const done = useGame((g) => runDone(kind, g));
  const nextT = useGame((g) => nextReadingT(kind, g));
  const started = start !== null;
  return (
    <div className="stack cool-panel">
      {!started && <Fill kind={kind} />}
      <Controls kind={kind} />
      {!started ? (
        <button
          className="btn primary big"
          data-testid="start-stopwatch"
          onClick={() => startStopwatch(kind)}
        >
          ⏱ {et('cool.start')}
        </button>
      ) : (
        <>
          {/* the offer comes first, so it is seen without scrolling */}
          {!done && <PartnerOffer kind={kind} />}
          {done ? (
            <p className="done-line" data-testid="cool-done">
              ✓ {et('cool.done', { n: readings.length })}
            </p>
          ) : atMark && !partner ? (
            <ThermoReadingButton
              label={et('cool.readAt', { t: formatClock(nextT) })}
              onRead={() => openThermoReading(kind)}
            />
          ) : (
            <>
              <p className="muted" data-testid="cool-next">
                {partner
                  ? et('cool.partnerReads', { t: formatClock(nextT) })
                  : et('cool.waitNext', { t: formatClock(nextT) })}
              </p>
              <SpeedSelect<Speed>
                label={et('speed.label')}
                value={speed}
                options={SPEEDS}
                onChange={(v) => useRun.setState({ speed: v })}
              />
            </>
          )}
        </>
      )}
      <ThermoLook />
      {readings.length > 0 && (
        <ReadingsList
          rows={readings.map((r) => [(r.t / 60).toFixed(1), r.value.toFixed(1)])}
          headers={[et('readings.timeMin'), et('readings.temp')]}
        />
      )}
    </div>
  );
}

export function makeCoolStage(kind: RunKind): StageModule {
  return {
    id: kind,
    camera: 'calorimeter',
    sheet: 'mid',
    titleKey: `stage.${kind}.title`,
    instrKey: `stage.${kind}.instr`,
    hintKey: `stage.${kind}.hint`,
    enter: () => {
      const lab = useRun.getState().lab;
      useRun.setState({
        calorimeterAt: 'stand',
        thermoIn: true,
        stopwatchStart: null,
        partner: false,
        partnerAsked: false,
        speed: 1,
      });
      // the lid is set aside to pour; the student puts it back
      if (lab.state.contents === 'none') {
        lab.setLid(false);
        lab.setStirring(false);
      }
    },
    useWaitingFor: () => {
      // before the start: the next thing still to do (a string, so the selector is stable)
      const todo = useRun((s) => {
        if (s.stopwatchStart !== null || s.hudTick < 0) return null;
        const st = s.lab.state;
        if (st.contents === 'none' || !atMarkLevel()) return 'wait.pour';
        if (!st.lid) return 'wait.lid';
        if (!st.stirring) return 'wait.stir';
        if (st.fan === 0) return 'wait.fan';
        return 'wait.start';
      });
      const n = useGame((g) => g.readings[kind].readings.length);
      const done = useGame((g) => runDone(kind, g));
      if (todo) return todo;
      return done ? null : { key: 'wait.cool', vars: { n } };
    },
    beforeNext: async () => {
      useRun.setState({ stopwatchStart: null, partner: false, speed: 1, atMark: false });
      return true;
    },
    autoFill: () => {
      const lab = useRun.getState().lab;
      useRun.setState({ calorimeterAt: 'stand', thermoIn: true });
      if (lab.state.contents === 'none') lab.pour(kind, lab.hidden.markDepth);
      lab.setLid(true);
      lab.setStirring(true);
      lab.setFan(useGame.getState().readings.water.fan ?? CONFIG.fanSpeed);
      startStopwatch(kind);
      for (let i = 0; i < 400 && !runDone(kind); i++) {
        if (!advanceToMark(60)) break;
        submitReading({ kind: 'thermo', purpose: kind }, trueReading(lab, true));
      }
      useRun.setState({ stopwatchStart: null, atMark: false });
    },
    Panel: () => <Panel kind={kind} />,
  };
}
