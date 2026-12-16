import { useState } from 'react';
import type { StageModule } from '../../../engine/stages';
import { addMistake, useGame } from '../game';
import { useExpT } from '../i18n';
import { CONFIG } from '../content';
import { coolingFit, idealCoolingPoints, isMaxPoint, tableMax } from '../analysis';
import { Graph } from '../../../ui/Graph';
import { NumPad } from '../../../ui/NumPad';

const r2 = (x: number) => Math.round(x * 100) / 100;

function setGraph(p: Partial<ReturnType<typeof useGame.getState>['graph']>) {
  const g = useGame.getState();
  useGame.setState({ graph: { ...g.graph, ...p } });
}

/** Tap on a reading: first the maximum (θ₁), then the points of the cooling line. */
export function tapPoint(index: number): void {
  const g = useGame.getState();
  const table = g.readings.table;
  const p = table[index];
  if (!p) return;
  const practice = g.mode === 'practice';
  if (g.graph.theta1T === null) {
    if (!isMaxPoint(table, p.t)) {
      addMistake('graph_theta1_wrong');
      if (practice) {
        useGame.setState({ feedback: { key: 'graph.notMax', tone: 'warn' } });
        return;
      }
    }
    setGraph({ theta1T: p.t, theta1: p.value });
    useGame.setState({ feedback: null });
    return;
  }
  if (p.t === g.graph.theta1T) return;
  const has = g.graph.coolingPoints.includes(p.t);
  let feedback: typeof g.feedback = null;
  if (!has && p.t < g.graph.theta1T) {
    addMistake('graph_rise_points');
    if (practice) feedback = { key: 'graph.risePoint', tone: 'warn' };
  }
  const pts = has
    ? g.graph.coolingPoints.filter((t) => t !== p.t)
    : [...g.graph.coolingPoints, p.t].sort((a, b) => a - b);
  const fit = pts.length >= 2 ? coolingFit(table, pts) : null;
  setGraph({ coolingPoints: pts, theta2: fit ? r2(fit.intercept) : null, thetaM: null });
  useGame.setState({ feedback });
}

/** Returns true when the entry is accepted. */
export function submitThetaM(v: number): boolean {
  const g = useGame.getState();
  const { theta1, theta2 } = g.graph;
  if (theta1 === null || theta2 === null) return false;
  const expected = (theta1 + theta2) / 2;
  const first = g.graph.thetaMFirstOk === null;
  const tol = CONFIG.thetaMTol;
  if (Math.abs(v - expected) <= tol + 1e-9) {
    setGraph({ thetaM: v, thetaMFirstOk: first ? true : g.graph.thetaMFirstOk });
    useGame.setState({ feedback: { key: 'graph.thetaMOk', tone: 'ok' } });
    return true;
  }
  const isTheta1 = Math.abs(v - theta1) <= tol + 1e-9;
  if (isTheta1) addMistake('no_cooling_correction');
  setGraph({ thetaMFirstOk: first ? false : g.graph.thetaMFirstOk });
  if (g.mode === 'practice') {
    useGame.setState({
      feedback: { key: isTheta1 ? 'graph.noCorrection' : 'graph.thetaMWrong', tone: 'warn' },
    });
    return false;
  }
  setGraph({ thetaM: v });
  return true;
}

function GraphOverlay() {
  const et = useExpT();
  const table = useGame((s) => s.readings.table);
  const graph = useGame((s) => s.graph);
  const fit = graph.coolingPoints.length >= 2 ? coolingFit(table, graph.coolingPoints) : null;
  const last = table[table.length - 1]?.t ?? 60;
  return (
    <div className="graph-wrap">
      <Graph
        points={table.map((p) => ({
          x: p.t,
          y: p.value,
          mark:
            p.t === graph.theta1T ? 'max' : graph.coolingPoints.includes(p.t) ? 'line' : undefined,
        }))}
        xLabel={et('graph.xLabel')}
        yLabel={et('graph.yLabel')}
        ariaLabel={et('graph.aria')}
        xStep={60}
        line={fit ? { slope: fit.slope, intercept: fit.intercept, xEnd: last } : null}
        hLine={graph.theta1 !== null ? { y: graph.theta1 } : null}
        yMarker={graph.theta2 !== null ? { y: graph.theta2 } : null}
        onTap={tapPoint}
      />
      <p className="graph-legend">
        <span>○ {et('graph.legendReading')}</span>
        <span>
          ▲ {graph.theta1 !== null ? et('graph.theta1', { v: graph.theta1.toFixed(1) }) : 'θ₁'}
        </span>
        <span>■ {et('graph.legendLine')}</span>
        <span>
          ◆ {graph.theta2 !== null ? et('graph.theta2', { v: graph.theta2.toFixed(2) }) : 'θ₂'}
        </span>
      </p>
    </div>
  );
}

function Panel() {
  const et = useExpT();
  const graph = useGame((s) => s.graph);
  const [entering, setEntering] = useState(false);
  const [value, setValue] = useState('');

  if (entering)
    return (
      <NumPad
        label={et('graph.padThetaM')}
        unit="°C"
        value={value}
        onChange={setValue}
        submitLabel={et('reading.confirm')}
        deleteLabel={et('numpad.del')}
        onSubmit={() => {
          const v = Number(value);
          if (!value || !Number.isFinite(v)) return;
          if (submitThetaM(v)) setEntering(false);
          setValue('');
        }}
      />
    );

  const step =
    graph.theta1T === null
      ? 'graph.stepMax'
      : graph.coolingPoints.length < 2
        ? 'graph.stepLine'
        : graph.thetaM === null
          ? 'graph.stepThetaM'
          : 'graph.done';
  return (
    <div className="stack">
      <p className="step-prompt" data-testid="graph-step" data-step={step}>
        👉 {et(step)}
      </p>
      <ul className="facts">
        {graph.theta1 !== null && <li>{et('graph.theta1', { v: graph.theta1.toFixed(1) })}</li>}
        {graph.theta1 !== null && <li>{et('graph.points', { n: graph.coolingPoints.length })}</li>}
        {graph.theta2 !== null && <li>{et('graph.theta2', { v: graph.theta2.toFixed(2) })}</li>}
        {graph.thetaM !== null && <li>{et('graph.thetaM', { v: graph.thetaM.toFixed(2) })}</li>}
      </ul>
      {graph.theta2 !== null && (
        <button
          className={'btn primary' + (graph.thetaM === null ? ' pulse' : '')}
          data-testid="enter-thetaM"
          onClick={() => setEntering(true)}
        >
          {et('graph.enterThetaM')}
        </button>
      )}
      <div className="row two">
        {graph.theta1T !== null && (
          <button
            className="btn small"
            onClick={() => {
              setGraph({
                theta1T: null,
                theta1: null,
                coolingPoints: [],
                theta2: null,
                thetaM: null,
              });
              useGame.setState({ feedback: null });
            }}
          >
            {et('graph.changeMax')}
          </button>
        )}
        {graph.coolingPoints.length > 0 && (
          <button
            className="btn small"
            onClick={() => setGraph({ coolingPoints: [], theta2: null, thetaM: null })}
          >
            {et('graph.clearLine')}
          </button>
        )}
      </div>
    </div>
  );
}

export const graphStage: StageModule = {
  id: 'graph',
  camera: 'overview',
  titleKey: 'stage.graph.title',
  instrKey: 'stage.graph.instr',
  hintKey: 'stage.graph.hint',
  useWaitingFor: () =>
    useGame((s) =>
      s.graph.thetaM !== null && s.graph.coolingPoints.length >= 2 ? null : 'wait.graph',
    ),
  autoFill: () => {
    const table = useGame.getState().readings.table;
    const max = tableMax(table);
    if (!max) return;
    const pts = idealCoolingPoints(table);
    const fit = coolingFit(table, pts);
    const theta2 = fit ? r2(fit.intercept) : max.value;
    setGraph({
      theta1T: max.t,
      theta1: max.value,
      coolingPoints: pts,
      theta2,
      thetaM: r2((max.value + theta2) / 2),
      thetaMFirstOk: true,
    });
  },
  Panel,
  Overlay: GraphOverlay,
};
