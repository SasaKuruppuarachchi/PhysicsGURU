import type { StageModule } from '../../../engine/stages';
import type { XY } from '../../../sim/linefit';
import { addMistake, askConfirm, useGame } from '../game';
import { useExpT } from '../i18n';
import { LineGraph, axesFor, snapTo } from '../../../ui/LineGraph';
import { CONFIG } from '../content';
import { graphExtent, graphPoints, judgeLine, lineErrors, startHandles } from '../analysis';

/** The handles the student is moving (before the first drag: a flat start line). */
let draft: [XY, XY] | null = null;

function handlesNow(): [XY, XY] {
  const g = useGame.getState().graph;
  if (g.p1 && g.p2) return [g.p1, g.p2];
  draft ??= startHandles(graphPoints());
  return draft;
}

export function setHandles(h: [XY, XY]): void {
  const g = useGame.getState();
  useGame.setState({ graph: { ...g.graph, p1: h[0], p2: h[1] }, feedback: null });
}

/** Judge the line and store it with the best line (for the record and the calculation). */
function storeJudgement(): ReturnType<typeof judgeLine> {
  const g = useGame.getState();
  const pts = graphPoints();
  const h = handlesNow();
  const j = judgeLine(pts, h);
  if (!j) return null;
  const err = lineErrors(pts, g);
  useGame.setState({
    graph: {
      ...g.graph,
      p1: h[0],
      p2: h[1],
      G: j.line.G,
      C: j.line.C,
      bestG: j.best.G,
      bestC: j.best.C,
      dG: err?.dG ?? j.best.dG,
      dC: err?.dC ?? j.best.dC,
      gradientError: Math.round(j.quality.gradientError * 10000) / 10000,
    },
  });
  return j;
}

function fmt(v: number): string {
  return Number(v.toPrecision(4)).toString(); // as in the calc notebook
}

export function GraphOverlay() {
  const et = useExpT();
  const graph = useGame((s) => s.graph);
  const stage = useGame((s) => s.stage);
  const pts = graphPoints();
  const h: [XY, XY] = graph.p1 && graph.p2 ? [graph.p1, graph.p2] : handlesNow();
  const showBest = stage !== 'graph' && graph.bestG !== null && graph.bestC !== null;
  const ext = graphExtent(pts);
  return (
    <div className="graph-wrap">
      <LineGraph
        points={pts}
        xLabel="1/u (10⁻² cm⁻¹)"
        yLabel="1/v (10⁻² cm⁻¹)"
        extent={{ x: ext.x[1], y: ext.y[1] }}
        yFrom={ext.y[0]}
        handles={h}
        onHandles={stage === 'graph' ? setHandles : undefined}
        best={showBest ? { G: graph.bestG!, C: graph.bestC! } : null}
        ariaLabel={et('graph.aria')}
      />
    </div>
  );
}

function Panel() {
  const et = useExpT();
  const graph = useGame((s) => s.graph);
  const h = graph.p1 && graph.p2 ? [graph.p1, graph.p2] : handlesNow();
  return (
    <div className="graph-panel">
      <p data-testid="handles">
        P₁ ({fmt(h[0]!.x)}, {fmt(h[0]!.y)}) · P₂ ({fmt(h[1]!.x)}, {fmt(h[1]!.y)})
      </p>
      <p className="muted small">{et('graph.dragHelp')}</p>
    </div>
  );
}

export const graphStage: StageModule = {
  id: 'graph',
  camera: 'overview',
  titleKey: 'stage.graph.title',
  instrKey: 'stage.graph.instr',
  hintKey: 'stage.graph.hint',
  enter: () => {
    draft = null;
  },
  useWaitingFor: () => {
    const moved = useGame((s) => s.graph.p1 !== null);
    return moved ? null : 'wait.graph';
  },
  beforeNext: async () => {
    const j = storeJudgement();
    if (!j) return true;
    const e = j.quality.gradientError;
    if (Math.abs(e) > CONFIG.graph.warnFrom) {
      if (useGame.getState().mode === 'practice') {
        const keep = await askConfirm(e > 0 ? 'graph.confirmSteep' : 'graph.confirmFlat');
        if (!keep) return false;
      }
      addMistake('graph_line_off', e * 100);
    }
    return true;
  },
  autoFill: () => {
    const pts = graphPoints();
    const fit = judgeLine(pts, startHandles(pts))?.best;
    if (!fit) return;
    const ext = graphExtent(pts);
    const ax = axesFor(pts, { x: ext.x[1], y: ext.y[1] }, ext.y[0]);
    const at = (x: number): XY => ({
      x: snapTo(x, ax.xStep),
      y: snapTo(fit.G * snapTo(x, ax.xStep) + fit.C, ax.yStep),
    });
    // a careful student puts the two points far apart: at 1/u = 0 (C read there) and past the
    // last point
    setHandles([at(0), at(Math.max(...pts.map((p) => p.x)))]);
    storeJudgement();
  },
  Panel,
  Overlay: GraphOverlay,
};
