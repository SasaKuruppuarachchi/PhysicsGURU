/**
 * The spectrometer's controls in the stage panel: focus sliders with fine steps, the slit, the
 * telescope (coarse while free, the tangent screw once clamped), the prism table, and the three
 * levelling screws. Every action goes through `act` (a cheer when something comes right).
 */
import { RepeatButton } from '../../../ui/RepeatButton';
import { SPECTRO_PARAMS as P } from '../../../sim/spectroParams';
import { SCREWS, type ScrewId } from '../../../sim/spectrometer';
import { act, pastMinMin } from '../actions';
import { useGame } from '../game';
import { useRun } from '../run';
import { useExpT, type Exp21Key } from '../i18n';

export type FocusId = 'eyepiece' | 'objective' | 'collimator' | 'slit';

const RANGE: Record<FocusId, readonly [number, number]> = {
  eyepiece: P.eyepieceMm,
  objective: P.focusMm,
  collimator: P.focusMm,
  slit: P.slitMm,
};
const STEP: Record<FocusId, number> = {
  eyepiece: 0.1,
  objective: 0.25,
  collimator: 0.25,
  slit: 0.01,
};

function get(id: FocusId): number {
  const s = useRun.getState().spectro.state;
  return id === 'eyepiece'
    ? s.eyepiece
    : id === 'objective'
      ? s.objective
      : id === 'collimator'
        ? s.collimator
        : s.slit;
}

export function setFocus(id: FocusId, v: number): void {
  act((b) => {
    if (id === 'eyepiece') b.setEyepiece(v);
    else if (id === 'objective') b.setObjective(v);
    else if (id === 'collimator') b.setCollimator(v);
    else b.setSlit(v);
  });
}

/** A knob as a slider, with − and + for the last small turns. */
export function FocusSlider({ id }: { id: FocusId }) {
  const et = useExpT();
  useRun((s) => s.ver);
  const v = get(id);
  const [lo, hi] = RANGE[id];
  const step = STEP[id];
  const label = et(`knob.${id}` as Exp21Key);
  return (
    <div className="knob-row" data-testid={`knob-${id}`}>
      <label className="knob-label">
        <span>{label}</span>
        <input
          type="range"
          min={lo}
          max={hi}
          step={step / 2}
          value={v}
          aria-label={label}
          onChange={(e) => setFocus(id, Number(e.target.value))}
        />
      </label>
      <div className="row knob-steps">
        <RepeatButton
          className="icon"
          label={et('knob.less', { k: label })}
          testId={`knob-${id}-minus`}
          onStep={() => setFocus(id, get(id) - step)}
        >
          −
        </RepeatButton>
        <RepeatButton
          className="icon"
          label={et('knob.more', { k: label })}
          testId={`knob-${id}-plus`}
          onStep={() => setFocus(id, get(id) + step)}
        >
          +
        </RepeatButton>
      </div>
    </div>
  );
}

/** The telescope: turn left or right (free), clamp, then the tangent screw by the minute. */
export function TelescopeControls() {
  const et = useExpT();
  useRun((s) => s.ver);
  const clamped = useRun((s) => s.spectro.state.telClamped);
  const magnify = useRun((s) => s.magnify);
  const turn = (deg: number) => act((b) => b.turnTelescope(deg));
  return (
    <div className="stack tel-controls" data-testid="telescope-controls">
      <div className="row turn-row">
        {clamped ? (
          <>
            <RepeatButton
              className=""
              label={et('tel.fineLeft')}
              testId="tel-fine-left"
              onStep={() => turn(1 / 60)}
            >
              ◀ 1′
            </RepeatButton>
            <RepeatButton
              className=""
              label={et('tel.fineRight')}
              testId="tel-fine-right"
              onStep={() => turn(-1 / 60)}
            >
              1′ ▶
            </RepeatButton>
          </>
        ) : (
          <>
            <RepeatButton
              className=""
              label={et('tel.leftBig')}
              testId="tel-left-big"
              onStep={() => turn(3)}
            >
              ◀◀
            </RepeatButton>
            <RepeatButton
              className=""
              label={et('tel.left')}
              testId="tel-left"
              onStep={() => turn(0.2)}
            >
              ◀
            </RepeatButton>
            <RepeatButton
              className=""
              label={et('tel.right')}
              testId="tel-right"
              onStep={() => turn(-0.2)}
            >
              ▶
            </RepeatButton>
            <RepeatButton
              className=""
              label={et('tel.rightBig')}
              testId="tel-right-big"
              onStep={() => turn(-3)}
            >
              ▶▶
            </RepeatButton>
          </>
        )}
      </div>
      {!clamped && <p className="muted small">{et('tel.holdNote')}</p>}
      <div className="row turn-row">
        <button
          className={'btn small' + (clamped ? ' primary' : '')}
          aria-pressed={clamped}
          data-testid="tel-clamp"
          onClick={() => act((b) => b.clampTelescope(!clamped))}
        >
          {clamped ? '🔒 ' + et('tel.clamped') : '🔓 ' + et('tel.clamp')}
        </button>
        <button
          className="btn small"
          aria-pressed={magnify}
          data-testid="tel-magnify"
          onClick={() => useRun.setState({ magnify: !magnify })}
        >
          🔍 {magnify ? et('tel.unmagnify') : et('tel.magnify')}
        </button>
      </div>
    </div>
  );
}

/** The prism table: unclamp, turn anticlockwise or clockwise (seen from above), clamp. */
export function TableControls() {
  const et = useExpT();
  useRun((s) => s.ver);
  const clamped = useRun((s) => s.spectro.state.tableClamped);
  const turn = (deg: number) => act((b) => b.turnTable(deg));
  return (
    <div className="stack" data-testid="table-controls">
      {!clamped && (
        <div className="row turn-row">
          <RepeatButton
            className=""
            label={et('table.acwBig')}
            testId="table-acw-big"
            onStep={() => turn(1)}
          >
            ⟲ 1°
          </RepeatButton>
          <RepeatButton
            className=""
            label={et('table.acw')}
            testId="table-acw"
            onStep={() => turn(0.2)}
          >
            ⟲
          </RepeatButton>
          <RepeatButton
            className=""
            label={et('table.cw')}
            testId="table-cw"
            onStep={() => turn(-0.2)}
          >
            ⟳
          </RepeatButton>
          <RepeatButton
            className=""
            label={et('table.cwBig')}
            testId="table-cw-big"
            onStep={() => turn(-1)}
          >
            1° ⟳
          </RepeatButton>
        </div>
      )}
      <button
        className={'btn small' + (clamped ? ' primary' : '')}
        aria-pressed={clamped}
        data-testid="table-clamp"
        onClick={() => {
          act((b) => b.clampTable(!clamped));
          // practice: clamped before the image turned back (minimum deviation not reached)
          const g = useGame.getState();
          const past = pastMinMin();
          if (!clamped && g.mode === 'practice' && g.stage === 'mindev' && past !== null)
            useGame.setState({
              feedback:
                past > P.minDevTolMin
                  ? { key: 'mindev.clampEarly', tone: 'warn' }
                  : { key: 'mindev.clampOk', tone: 'ok' },
            });
        }}
      >
        {clamped ? '🔒 ' + et('table.clamped') : '🔓 ' + et('table.clamp')}
      </button>
    </div>
  );
}

const SCREW_STEP = 0.01;

export function setScrew(k: ScrewId, h: number): void {
  act((b) => b.setScrew(k, h));
}

/** The levelling screws D, E, F: a slider each, with ▲ ▼ for small turns. */
export function ScrewControls() {
  const et = useExpT();
  useRun((s) => s.ver);
  const screws = useRun((s) => s.spectro.state.screws);
  return (
    <div className="screws" data-testid="screws">
      {SCREWS.map((k) => (
        <div key={k} className="screw-row">
          <b className="screw-name">{k}</b>
          <input
            type="range"
            min={-P.screwTravelMm}
            max={P.screwTravelMm}
            step={SCREW_STEP / 2}
            value={screws[k]}
            aria-label={et('screw.aria', { k })}
            data-testid={`screw-${k}`}
            onChange={(e) => setScrew(k, Number(e.target.value))}
          />
          <RepeatButton
            className="icon"
            label={et('screw.down', { k })}
            testId={`screw-${k}-down`}
            onStep={() => setScrew(k, useRun.getState().spectro.state.screws[k] - SCREW_STEP)}
          >
            ▼
          </RepeatButton>
          <RepeatButton
            className="icon"
            label={et('screw.up', { k })}
            testId={`screw-${k}-up`}
            onStep={() => setScrew(k, useRun.getState().spectro.state.screws[k] + SCREW_STEP)}
          >
            ▲
          </RepeatButton>
        </div>
      ))}
    </div>
  );
}
