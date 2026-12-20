/**
 * 21(ii): the prism on the levelled table with light falling on face AB; the refracted image
 * found with the telescope; the table turned slowly the way that brings the image towards the
 * direct position, the telescope following it, until the image stops and turns back. There the
 * table is clamped: minimum deviation. Practice draws the deviation against the angle of
 * incidence as the student turns (the curve and its lowest point).
 */
import type { StageModule } from '../../../engine/stages';
import { SPECTRO_PARAMS as P } from '../../../sim/spectroParams';
import { pointAt, toMinDeviation } from '../../../sim/spectroProcedure';
import { deviationDeg } from '../../../sim/spectroCalc';
import { act, pastMinMin } from '../actions';
import { useRun, spectro } from '../run';
import { addMistake, askConfirm, patchProcedure, useGame } from '../game';
import { useExpT } from '../i18n';
import { TableControls, TelescopeControls } from './controls';

/** The deviation against the angle of incidence, as traced while turning (no numbers). */
function TraceGraph() {
  const et = useExpT();
  const trace = useGame((s) => s.trace);
  const practice = useGame((s) => s.mode === 'practice');
  if (!practice || trace.length < 3) return null;
  const W = 260;
  const H = 110;
  const is = trace.map((p) => p.i);
  const ds = trace.map((p) => p.dev);
  // room on the low side: the table lowers i, so the curve turning back up stays in view
  const i0 = Math.min(...is) - 3;
  const i1 = Math.max(...is) + 0.5;
  const d0 = Math.min(...ds) - 0.05;
  const d1 = Math.max(...ds) + 0.05;
  const x = (i: number) => 24 + ((i - i0) / (i1 - i0)) * (W - 32);
  const y = (d: number) => 8 + (1 - (d - d0) / (d1 - d0)) * (H - 28);
  const last = trace[trace.length - 1]!;
  return (
    <figure className="trace" data-testid="trace">
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={et('trace.aria')}>
        <rect x={0} y={0} width={W} height={H} fill="#fff" />
        <line x1={24} y1={H - 20} x2={W - 6} y2={H - 20} stroke="#1e2a3a" />
        <line x1={24} y1={4} x2={24} y2={H - 20} stroke="#1e2a3a" />
        {trace.map((p, k) => (
          <circle key={k} cx={x(p.i)} cy={y(p.dev)} r={2.2} fill="#2f6fb0" />
        ))}
        <circle
          cx={x(last.i)}
          cy={y(last.dev)}
          r={5}
          fill="none"
          stroke="#c0392b"
          strokeWidth={2}
        />
        <text x={W - 6} y={H - 6} textAnchor="end" fontSize={13} fill="#1e2a3a">
          i
        </text>
        <text x={4} y={14} fontSize={13} fill="#1e2a3a">
          d
        </text>
      </svg>
      <figcaption className="muted small">{et('trace.caption')}</figcaption>
    </figure>
  );
}

function Panel() {
  const et = useExpT();
  useRun((s) => s.ver);
  const placed = useRun((s) => s.spectro.state.prism !== null);
  if (!placed)
    return (
      <button
        className="btn primary"
        data-testid="place-prism"
        onClick={() => {
          act((b) => {
            b.placePrism('refract');
            b.clampTable(false);
          });
        }}
      >
        🔺 {et('prism.placeRefract')}
      </button>
    );
  return (
    <div className="stack">
      <TelescopeControls />
      <p className="muted small">{et('mindev.tableLabel')}</p>
      <TableControls />
      <TraceGraph />
    </div>
  );
}

export const mindevStage: StageModule = {
  id: 'mindev',
  camera: 'top',
  titleKey: 'stage.mindev.title',
  instrKey: 'stage.mindev.instr',
  hintKey: 'stage.mindev.hint',
  sheet: 'mid',
  useWaitingFor: () => {
    useRun((s) => s.ver);
    const found = useRun((s) => s.found.refracted);
    const turns = useGame((s) => s.trace.length);
    const b = spectro();
    if (!b.state.prism) return 'wait.prismRefract';
    if (!found) return 'wait.refracted';
    if (turns < 2) return 'wait.turnTable';
    if (!b.state.tableClamped) return 'wait.clampTable';
    return null;
  },
  beforeNext: async () => {
    const past = pastMinMin();
    patchProcedure({ pastMinMin: past === null ? null : Math.round(past * 100) / 100 });
    if (past === null || past <= P.minDevTolMin) return true;
    if (useGame.getState().mode === 'practice' && !(await askConfirm('mindev.notYet')))
      return false;
    addMistake('not_min_deviation', past);
    return true;
  },
  autoFill: () => {
    act((b) => {
      if (!b.state.prism) b.placePrism('refract');
      toMinDeviation(b);
      pointAt(b, 'refracted');
      b.clampTelescope(false);
    });
    useRun.setState({ found: { ...useRun.getState().found, refracted: true } });
    const b = spectro();
    const h = b.hidden;
    useGame.setState({
      trace: [
        { i: h.placeI, dev: deviationDeg(h.placeI, h.A, h.n)! },
        { i: b.incidence()!, dev: b.deviation()! },
      ],
    });
  },
  Panel,
};
