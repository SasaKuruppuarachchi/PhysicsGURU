/**
 * HTML instruments of sheet 31: the four thermometers' scales near their threads (0.5 °C
 * divisions) with their trend in words and arrows, and the magnified callipers or metre rule.
 */
import { MeterZoom, ScaleZoom } from '../../../ui/circuit';
import { VernierZoom } from '../../../ui/VernierZoom';
import { THERMO_IDS, type ThermoId } from '../../../sim/searleLab';
import { useRun } from '../run';
import { useGame } from '../game';
import { useExpT } from '../i18n';
import { thermoShown, trendOf } from '../truth';
import { thetaOf } from '../readings';

const NAME: Record<ThermoId, string> = { t1: 'θ₁', t2: 'θ₂', t3: 'θ₃', t4: 'θ₄' };

const ARROW = { up: '▲', down: '▼', steady: '■' } as const;

function Gauge({ id, canRead }: { id: ThermoId; canRead: boolean }) {
  const et = useExpT();
  useRun((s) => s.hudTick);
  const lab = useRun.getState().lab;
  const t = thermoShown(lab, id);
  const tr = trendOf(lab.state.trend[id]);
  const read = useGame((s) => thetaOf(id, s));
  const busy = useGame((s) => s.reading !== null);
  return (
    <div className="gauge" data-testid={`gauge-${id}`} data-trend={tr} data-value={t.toFixed(2)}>
      <div className="gauge-head">
        <strong>
          {NAME[id]} <small>°C</small>
        </strong>
        <span className={'trend ' + tr} data-testid={`trend-${id}`}>
          <span aria-hidden>{ARROW[tr]}</span> {et(`trend.${tr}`)}
        </span>
      </div>
      <MeterZoom
        value={t}
        fullScale={100}
        divisions={200}
        unit=""
        width={84}
        half={6}
        major={4}
        edgeLabels={false}
        label={et('thermo.aria', { n: NAME[id] })}
      />
      {canRead &&
        (read ? (
          <p className="gauge-done" data-testid={`read-${id}-done`}>
            <span className="done-tag" aria-hidden>
              ✓
            </span>{' '}
            {read.value.toFixed(1)} °C
          </p>
        ) : (
          <button
            className="btn small primary"
            data-testid={`read-${id}`}
            disabled={busy}
            onClick={() => useGame.setState({ reading: { kind: 'thermo', which: id } })}
          >
            {et('read.theta', { n: NAME[id] })}
          </button>
        ))}
    </div>
  );
}

/** The four thermometers; read buttons in the reading stage. */
export function ThermoDashboard({ canRead }: { canRead: boolean }) {
  const et = useExpT();
  return (
    <div className="instruments dashboard" data-testid="dashboard">
      {THERMO_IDS.map((id) => (
        <Gauge key={id} id={id} canRead={canRead} />
      ))}
      <p className="dash-note" data-testid="thermo-division">
        {et('thermo.division')}
      </p>
    </div>
  );
}

/** The callipers' scales at the pending D or d, or the metre rule from the first hole. */
export function LengthZoom() {
  const et = useExpT();
  const reading = useGame((s) => s.reading);
  const lab = useRun((s) => s.lab);
  if (!reading || (reading.kind !== 'D' && reading.kind !== 'd')) return null;
  if (reading.kind === 'd' && reading.by === 'rule')
    return (
      <div className="instruments length-zoom" data-testid="rule-zoom">
        <p className="muted small">{et('d.ruleHelp')}</p>
        <ScaleZoom x={lab.hidden.holeSpacing * 100} label={et('d.ruleAria')} max={100} />
      </div>
    );
  const mm =
    reading.kind === 'D' ? lab.hidden.diameters[reading.i]! * 1000 : lab.hidden.holeSpacing * 1000;
  return (
    <div className="instruments length-zoom" data-testid="length-zoom">
      <p className="muted small">{et('vernier.help')}</p>
      <p className="muted small">
        <b>{et('vernier.lc')}</b>
      </p>
      <VernierZoom valueMm={mm} label={et('vernier.aria')} />
    </div>
  );
}
