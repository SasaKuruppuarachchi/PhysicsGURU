/**
 * The graph stage: both cooling curves, and a tangent to each at the four temperatures θ′. The
 * student turns the line (it pivots where the curve crosses θ′) until it only touches the curve;
 * the app reads where it crosses θ₁ and θ₂, which gives t_w or t_l.
 */
import { useEffect, useState } from 'react';
import type { StageModule } from '../../../engine/stages';
import { RepeatButton } from '../../../ui/RepeatButton';
import { addMistake, useGame } from '../game';
import { useRun } from '../run';
import { CONFIG, type RunKind } from '../content';
import { useExpT } from '../i18n';
import { createRng } from '../../../sim/rng';
import { curveGradient, gradientError, pointsOf, tangentMinutes } from '../analysis';
import { CoolingGraph, type DrawnTangent } from '../ui/CoolingGraph';

interface Slot {
  i: number;
  kind: RunKind;
  theta: number;
}

/** the tangents in order: at each θ′ the water's, then the liquid's */
function slots(): Slot[] {
  return CONFIG.thetas.flatMap((theta, i) => [
    { i, kind: 'water' as const, theta },
    { i, kind: 'liquid' as const, theta },
  ]);
}

function slotDone(s: Slot, g = useGame.getState()): boolean {
  const tg = g.graph.tangents[s.i];
  return !!tg && (s.kind === 'water' ? tg.w : tg.l) !== null;
}

function currentSlot(g = useGame.getState()): Slot | null {
  return slots().find((s) => !slotDone(s, g)) ?? null;
}

/** where the student's line starts: clearly off, steeper or shallower (seeded per slot) */
function startGradient(s: Slot, truth: number): number {
  const r = createRng(useRun.getState().seed).fork(`tangent-${s.i}-${s.kind}`);
  return truth * (r.chance(0.5) ? r.uniform(0.45, 0.65) : r.uniform(1.5, 1.9));
}

/** Store a tangent; practice refuses a line that clearly cuts the curve, with which way to turn. */
export function setTangent(s: Slot, slope: number): boolean {
  const g = useGame.getState();
  const c = curveGradient(s.kind, s.theta);
  if (!c) return false;
  const err = slope / c.slope - 1;
  if (Math.abs(err) > CONFIG.graph.offFrom) {
    if (g.mode === 'practice') {
      useGame.setState({
        feedback: { key: err < 0 ? 'graph.steeper' : 'graph.shallower', tone: 'warn' },
      });
      return false;
    }
    addMistake('tangent_off', err);
  }
  const tangents = g.graph.tangents.map((tg, i) =>
    i !== s.i
      ? tg
      : s.kind === 'water'
        ? { ...tg, w: round4(slope), wTrue: round4(c.slope) }
        : { ...tg, l: round4(slope), lTrue: round4(c.slope) },
  );
  useGame.setState({
    graph: { tangents, gradientError: gradientError(tangents) },
    feedback: {
      // say how good it was: within the full-marks band, or a little off
      key: Math.abs(err) <= CONFIG.graph.fullWithin ? 'graph.setGood' : 'graph.set',
      tone: 'ok',
      vars: { t: (tangentMinutes(slope) ?? 0).toFixed(2) },
    },
  });
  return true;
}

const round4 = (x: number) => Math.round(x * 1e4) / 1e4;

function TangentControls({ s }: { s: Slot }) {
  const et = useExpT();
  const c = curveGradient(s.kind, s.theta);
  const [draft, setDraft] = useState(() => (c ? startGradient(s, c.slope) : -1));
  // the overlay draws the line in hand
  useEffect(() => useRun.setState({ tangentDraft: draft }), [draft]);
  if (!c) return <p className="muted">{et('graph.noCurve')}</p>;
  // the slider turns the line: |gradient| on a log scale from a fifth to five times the curve's
  const lo = Math.log(-c.slope / 5);
  const hi = Math.log(-c.slope * 5);
  const pos = (Math.log(-draft) - lo) / (hi - lo);
  // gradients are negative: from five times as steep as the curve to a fifth as steep
  const set = (v: number) => setDraft(Math.max(c.slope * 5, Math.min(c.slope / 5, v)));
  const t = tangentMinutes(draft);
  return (
    <div className="stack" data-testid="tangent-controls">
      <p className="tangent-target" data-testid="tangent-target">
        {et('graph.which', {
          n: slots().findIndex((x) => x.i === s.i && x.kind === s.kind) + 1,
          total: 8,
          theta: s.theta,
          kind: et(`graph.${s.kind}`),
        })}
      </p>
      <div className="row tangent-turn">
        <RepeatButton
          className="btn"
          testId="turn-shallower"
          label={et('graph.turnShallower')}
          onStep={() => set(draft / 1.03)}
        >
          ↺
        </RepeatButton>
        <input
          type="range"
          className="tangent-range"
          data-testid="tangent-range"
          aria-label={et('graph.turn')}
          min={0}
          max={1000}
          value={Math.round(pos * 1000)}
          onChange={(e) => set(-Math.exp(lo + (Number(e.target.value) / 1000) * (hi - lo)))}
        />
        <RepeatButton
          className="btn"
          testId="turn-steeper"
          label={et('graph.turnSteeper')}
          onStep={() => set(draft * 1.03)}
        >
          ↻
        </RepeatButton>
      </div>
      <p className="tabular" data-testid="tangent-t">
        {s.kind === 'water' ? 't_w' : 't_l'} = {t !== null ? t.toFixed(2) : '—'} min
      </p>
      <button
        className="btn primary"
        data-testid="tangent-set"
        onClick={() => setTangent(s, draft)}
      >
        📐 {et('graph.setTangent')}
      </button>
    </div>
  );
}

function Summary() {
  const et = useExpT();
  const tangents = useGame((g) => g.graph.tangents);
  return (
    <table className="tangent-table" data-testid="tangent-table">
      <thead>
        <tr>
          <th>θ (°C)</th>
          <th>t_w (min)</th>
          <th>t_l (min)</th>
        </tr>
      </thead>
      <tbody>
        {tangents.map((tg) => (
          <tr key={tg.theta}>
            <td>{tg.theta}</td>
            <td>{tangentMinutes(tg.w)?.toFixed(2) ?? '…'}</td>
            <td>{tangentMinutes(tg.l)?.toFixed(2) ?? '…'}</td>
          </tr>
        ))}
      </tbody>
      <caption className="muted small">
        {et('graph.tableNote', { h: 2 * CONFIG.halfRange })}
      </caption>
    </table>
  );
}

function Panel() {
  // select a number: a selector that builds a new object each time would re-render for ever
  const at = useGame((g) => slots().findIndex((x) => !slotDone(x, g)));
  const s = at >= 0 ? slots()[at]! : null;
  return (
    <div className="stack">
      {s && <TangentControls key={`${s.i}-${s.kind}`} s={s} />}
      <Summary />
    </div>
  );
}

/** The graph over the scene: the curves, the finished tangents faint, the one in hand bold. */
export function GraphOverlay() {
  const et = useExpT();
  const g = useGame();
  const draft = useRun((r) => r.tangentDraft);
  const s = currentSlot(g);
  const drawn: DrawnTangent[] = [];
  for (const tg of g.graph.tangents) {
    for (const kind of ['water', 'liquid'] as const) {
      const slope = kind === 'water' ? tg.w : tg.l;
      const c = curveGradient(kind, tg.theta, g);
      if (slope !== null && c) drawn.push({ kind, theta: tg.theta, t0: c.t, slope });
    }
  }
  if (s) {
    const c = curveGradient(s.kind, s.theta, g);
    if (c && draft !== null && draft < 0)
      drawn.push({ kind: s.kind, theta: s.theta, t0: c.t, slope: draft, active: true });
  }
  return (
    <div className="graph-overlay" data-testid="graph-overlay">
      <CoolingGraph
        water={pointsOf('water', g)}
        liquid={pointsOf('liquid', g)}
        focus={s?.kind ?? null}
        guideTheta={s?.theta ?? null}
        tangents={drawn}
        labels={{
          x: et('graph.x'),
          y: et('graph.y'),
          water: et('graph.water'),
          liquid: et('graph.liquid'),
        }}
      />
    </div>
  );
}

export const graphStage: StageModule = {
  id: 'graph',
  camera: 'overview',
  fullScreen: false,
  sheet: 'mid',
  titleKey: 'stage.graph.title',
  instrKey: 'stage.graph.instr',
  hintKey: 'stage.graph.hint',
  enter: () => useRun.setState({ tangentDraft: null }),
  useWaitingFor: () => {
    const left = useGame((g) => slots().filter((s) => !slotDone(s, g)).length);
    return left === 0 ? null : { key: 'wait.graph', vars: { n: left } };
  },
  autoFill: () => {
    for (const s of slots()) {
      const c = curveGradient(s.kind, s.theta);
      if (c) setTangent(s, c.slope);
    }
    useGame.setState({ feedback: null });
  },
  Panel,
  Overlay: GraphOverlay,
};
