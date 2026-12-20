import type { StageModule } from '../../../engine/stages';
import { VI_PARAMS } from '../../../sim/viParams';
import type { Meter } from '../../../sim/viLab';
import { bestRange, idealTargets, PRESS_S, readMeter, REST_S } from '../../../sim/viProcedure';
import { RepeatButton } from '../../../ui/RepeatButton';
import { useRun } from '../run';
import { currentTrial, doneReadings, patchTrial, useGame } from '../game';
import { useExpT } from '../i18n';
import { nudgeSlider, pressKey, setRange, setSlider, swapLeads } from '../actions';
import { advanceSim } from '../driver';
import { readingGood, seenOnStop, submitMeters } from '../readings';
import { offerStop } from '../trials';

/** Practice: clear this point's V and I and read the meters again (the mistake stays). */
function readAgain(): void {
  patchTrial({ V: null, I: null });
  useRun.setState({ seen: null, pressS: 0 });
  useGame.setState({ feedback: null });
}

/** Open the pad for V and I (from the needles as last seen). */
export function openReading(): void {
  const seen = useRun.getState().seen;
  if (!seen) return;
  if (seenOnStop(seen)) {
    useGame.setState({ feedback: { key: 'read.onStop', tone: 'warn' } });
    return;
  }
  pressKey(false);
  useGame.setState({ reading: { kind: 'meters', seen }, feedback: null });
}

function Notebook() {
  const et = useExpT();
  useGame((s) => s.readings);
  const rows = doneReadings();
  if (rows.length === 0) return null;
  return (
    <div className="notebook" data-testid="notebook">
      <table className="nb-table">
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">V (mV)</th>
            <th scope="col">I (mA)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td>{i + 1}</td>
              <td>{r.V}</td>
              <td>{r.I}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted small">{et('read.tableNote')}</p>
    </div>
  );
}

function RangeRow({ m }: { m: Meter }) {
  const et = useExpT();
  useRun((s) => s.ver);
  const now = useRun.getState().lab.state.range[m];
  const ranges = m === 'amm' ? VI_PARAMS.ammeterRanges : VI_PARAMS.voltmeterRanges;
  const unit = m === 'amm' ? 'mA' : 'mV';
  return (
    <div
      className="range-row"
      role="group"
      aria-label={et(m === 'amm' ? 'term.ammeter' : 'term.voltmeter')}
    >
      <span className="range-name">{et(m === 'amm' ? 'term.ammeter' : 'term.voltmeter')}</span>
      {ranges.map((fs, i) => (
        <button
          key={fs}
          className={'btn small' + (now === i ? ' primary' : '')}
          aria-pressed={now === i}
          data-testid={`range-${m}-${i}`}
          onClick={() => setRange(m, i)}
        >
          {now === i ? '✓ ' : ''}0–{fs} {unit}
        </button>
      ))}
    </div>
  );
}

function Rheostat() {
  const et = useExpT();
  useRun((s) => s.ver);
  const s = useRun.getState().lab.state.slider;
  return (
    <div className="rheostat-ctl">
      <label htmlFor="rheostat-slider">{et('read.rheostat')}</label>
      <input
        id="rheostat-slider"
        type="range"
        min={0}
        max={1000}
        value={Math.round(s * 1000)}
        data-testid="rheostat-slider"
        onChange={(e) => setSlider(Number(e.target.value) / 1000)}
      />
      <div className="row nudge-row">
        <RepeatButton
          className="btn small"
          label={et('read.towardA')}
          testId="slider-a"
          onStep={() => nudgeSlider(-0.01)}
        >
          ◀ A
        </RepeatButton>
        <span className="muted small" data-testid="slider-pos">
          {et('read.sliderAt', { p: Math.round(s * 100) })}
        </span>
        <RepeatButton
          className="btn small"
          label={et('read.towardB')}
          testId="slider-b"
          onStep={() => nudgeSlider(0.01)}
        >
          B ▶
        </RepeatButton>
      </div>
    </div>
  );
}

/** The tap key: held down while the finger is on it. */
function TapKeyButton() {
  const et = useExpT();
  useRun((s) => s.hudTick);
  const s = useRun.getState().lab.state;
  const down = s.keyDown;
  const release = () => pressKey(false);
  return (
    <button
      className={'btn tap-key' + (down ? ' closed' : '')}
      aria-pressed={down}
      data-testid="tap-key"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        pressKey(true);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) pressKey(true);
      }}
      onKeyUp={release}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span aria-hidden>{down ? '─●─' : '─ ○ ─'}</span> k ·{' '}
      {down ? et('read.keyDown', { s: s.log.keyOnRun.toFixed(1) }) : et('read.keyHold')}
    </button>
  );
}

function Panel() {
  const et = useExpT();
  const seen = useRun((s) => s.seen);
  const trial = useGame((s) => currentTrial(s));
  const n = useGame((s) => s.readings.trials.length);
  useRun((s) => s.hudTick);
  const s = useRun.getState().lab.state;
  const flagged = useRun((r) => r.backwards);
  const practice = useGame((g) => g.mode === 'practice');
  const planned = useGame((g) => g.procedure.trials);
  // shown from the first backwards kick until the leads are swapped (not only while k is down)
  const backwards = (m: Meter) =>
    flagged.includes(m) || (s.needle[m] <= VI_PARAMS.stopLow + 1e-9 && s.keyDown);
  return (
    <div className="stack">
      {n === 1 && !trial.V && <p className="muted">{et('read.firstTip')}</p>}
      <Rheostat />
      <RangeRow m="amm" />
      <RangeRow m="volt" />
      <TapKeyButton />
      {(['amm', 'volt'] as const).map(
        (m) =>
          backwards(m) && (
            <button key={m} className="btn" data-testid={`swap-${m}`} onClick={() => swapLeads(m)}>
              ⇄ {et('read.swap', { m: et(m === 'amm' ? 'term.ammeter' : 'term.voltmeter') })}
            </button>
          ),
      )}
      {trial.V && trial.I ? (
        <div className="point-done" data-testid="point-done">
          <p>
            V = {trial.V.value} mV · I = {trial.I.value} mA {readingGood(trial) ? '✓' : '⚠'}
          </p>
          {practice && !readingGood(trial) && (
            <button className="btn" data-testid="read-again" onClick={readAgain}>
              ↺ {et('read.again')}
            </button>
          )}
          <p className="muted">
            {n < planned ? et('read.nextPoint', { n: n + 1 }) : et('read.lastPoint')}
          </p>
        </div>
      ) : (
        <button
          className="btn primary"
          data-testid="read-meters"
          disabled={!seen}
          onClick={openReading}
        >
          👁 {et('read.read')}
        </button>
      )}
      <Notebook />
    </div>
  );
}

/** The auto-fill's current targets for each lab (tests and the debug panel). */
const TARGETS = new WeakMap<object, number[]>();

export const readStage: StageModule = {
  id: 'read',
  camera: 'read',
  titleKey: 'stage.read.title',
  instrKey: 'stage.read.instr',
  hintKey: 'stage.read.hint',
  enter: () => useRun.setState({ seen: null, pressS: 0 }),
  useWaitingFor: () => {
    const t = useGame((s) => currentTrial(s));
    return t.V && t.I ? null : 'wait.read';
  },
  beforeNext: async () => {
    pressKey(false);
    await offerStop();
    return true;
  },
  autoFill: () => {
    const lab = useRun.getState().lab;
    const i = useGame.getState().readings.trials.length - 1;
    // fixed at the first reading: the cell drifts while it is used, which would shrink the steps
    let targets = TARGETS.get(lab);
    if (!targets) TARGETS.set(lab, (targets = idealTargets(lab)));
    const target = targets[Math.min(i, 5)]!;
    lab.setSlider(lab.sliderFor(target));
    const sol = lab.solve({ keyDown: true });
    lab.setRange('amm', bestRange('amm', sol.I * 1000));
    lab.setRange('volt', bestRange('volt', sol.V * 1000));
    lab.pressKey(true);
    advanceSim(PRESS_S);
    const V = readMeter(lab, 'volt');
    const I = readMeter(lab, 'amm');
    const seen = useRun.getState().seen!;
    lab.pressKey(false);
    submitMeters(V, I, seen);
    advanceSim(REST_S);
  },
  Panel,
};
