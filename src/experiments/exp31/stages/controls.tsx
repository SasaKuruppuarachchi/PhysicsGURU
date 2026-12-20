import { SpeedSelect } from '../../../ui/controls';
import { useRun, type Speed } from '../run';
import { CONFIG } from '../content';
import { useExpT } from '../i18n';
import { SEARLE_PARAMS as P } from '../../../sim/searleParams';
import { isBoilingOver, type GenFlame } from '../../../sim/steamGenerator';
import { rearmSteady } from '../driver';

/** Re-render with the simulation after an action that changed it. */
export function bump(): void {
  useRun.setState({ hudTick: useRun.getState().hudTick + 1e-6 });
}

export function TimeSpeed() {
  const et = useExpT();
  const speed = useRun((s) => s.speed);
  return (
    <SpeedSelect<Speed>
      label={et('speed.label')}
      value={speed}
      options={[...CONFIG.speeds]}
      onChange={(s) => useRun.setState({ speed: s })}
    />
  );
}

const FLAMES: GenFlame[] = ['low', 'gentle', 'high'];

/** The generator's flame: small, gentle (the sheet's), strong. */
export function FlameControls() {
  const et = useExpT();
  const flame = useRun((s) => (s.hudTick >= 0 ? s.lab.state.gen.flame : 'off'));
  return (
    <div className="flame-row" role="group" aria-label={et('flame.label')}>
      <span className="muted small">🔥 {et('flame.label')}</span>
      {FLAMES.map((f) => (
        <button
          key={f}
          className="btn small"
          data-testid={`flame-${f}`}
          aria-pressed={flame === f}
          onClick={() => {
            useRun.getState().lab.setFlame(f);
            bump();
          }}
        >
          {et(`flame.${f}`)}
        </button>
      ))}
    </div>
  );
}

/** Raise or lower the constant-level tank: the head of water over the coil's inlet. */
export function setHead(h: number): void {
  // on the buttons' 2.5 mm grid, so every tap moves the level the same
  const step = P.headStep / 2;
  useRun.getState().lab.setHead(Math.round(Math.round(h / step) * step * 10000) / 10000);
  rearmSteady();
  bump();
}

/** The head, its − / + buttons, and whether it is inside the sheet's 2 cm – 3 cm. */
export function HeadControl() {
  const et = useExpT();
  const head = useRun((s) => (s.hudTick >= 0 ? s.lab.state.headSet : 0));
  const collecting = useRun((s) => (s.hudTick >= 0 ? s.lab.state.collecting : false));
  const [lo, hi] = P.headRange;
  const inside = head >= lo - 1e-9 && head <= hi + 1e-9;
  const cm = (head * 100).toFixed(1);
  return (
    <div className="head-row" data-testid="head-control" data-head={cm}>
      <span>
        🪣 {et('head.label')}: <strong data-testid="head-value">{cm} cm</strong>{' '}
        {inside ? (
          <span className="muted">✓ {et('head.inRange')}</span>
        ) : (
          <span className="bath-warn">⚠️ {et('head.outRange')}</span>
        )}
      </span>
      <div className="row">
        <button
          className="btn small"
          data-testid="head-down"
          aria-label={et('head.lower')}
          disabled={collecting || head <= P.headMin + 1e-9}
          onClick={() => setHead(head - P.headStep / 2)}
        >
          ⬇ {et('head.lower')}
        </button>
        <button
          className="btn small"
          data-testid="head-up"
          aria-label={et('head.raise')}
          disabled={collecting || head >= P.headMax - 1e-9}
          onClick={() => setHead(head + P.headStep / 2)}
        >
          ⬆ {et('head.raise')}
        </button>
      </div>
    </div>
  );
}

/** The tap that keeps the tank overflowing (off: the level falls). */
export function SupplyToggle() {
  const et = useExpT();
  const on = useRun((s) => (s.hudTick >= 0 ? s.lab.state.supply : true));
  const collecting = useRun((s) => (s.hudTick >= 0 ? s.lab.state.collecting : false));
  return (
    <div className="supply-row">
      <button
        className={'btn small' + (on ? ' active' : '')}
        data-testid="supply-toggle"
        aria-pressed={on}
        onClick={() => {
          useRun.getState().lab.setSupply(!on);
          bump();
        }}
      >
        🚰 {et(on ? 'supply.on' : 'supply.off')}
      </button>
      {!on && (
        <p className="bath-warn" role="status" data-testid="supply-off-warn">
          ⚠️ {et(collecting ? 'supply.offCollecting' : 'supply.offWarn')}
        </p>
      )}
    </div>
  );
}

/** The steam chamber in words: heating, or steam leaving the vent (its end at 100 °C). */
export function ChamberStatus() {
  const et = useExpT();
  const venting = useRun((s) => (s.hudTick >= 0 ? s.lab.venting : false));
  // now (the flame still strong) or only earlier: a past boil-over is a note, not a warning
  const over = useRun((s) => (s.hudTick >= 0 ? isBoilingOver(s.lab.state.gen) : false));
  const was = useRun((s) => (s.hudTick >= 0 ? s.lab.state.gen.log.boilOverS > 0 : false));
  return (
    <div className="steam-status" data-testid="chamber-status" data-venting={venting || undefined}>
      <p>
        {venting ? (
          <strong>
            <span className="done-tag" aria-hidden>
              ✓
            </span>{' '}
            💨 {et('chamber.venting')}
          </strong>
        ) : (
          <>♨️ {et('chamber.heating')}</>
        )}
      </p>
      {over ? (
        <p className="bath-warn" role="status" data-testid="boiling-over">
          ⚠️ {et('gen.boilingOver')}
        </p>
      ) : (
        was && (
          <p className="muted small" data-testid="boiled-over">
            {et('gen.boiledOver')}
          </p>
        )
      )}
    </div>
  );
}
