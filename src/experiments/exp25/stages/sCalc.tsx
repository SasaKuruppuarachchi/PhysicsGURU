import type { StageModule } from '../../../engine/stages';
import { reviewSteps } from '../../../engine/review';
import { addMistake, useGame } from '../game';
import { useExpT, type Exp25Key } from '../i18n';
import { CALC_STEPS, FORMULA, type CalcStep } from '../content';
import { checkCalc, D_ATMOSPHERE, expectedCalc, lineCalc } from '../analysis';
import { HelpedSteps } from '../../../ui/HelpedSteps';
import { Formulas, type FormulaLine } from '../../../ui/Formulas';
import { relationOf } from '../../../engine/relation';
import { help, round } from '../help';

const UNIT: Record<CalcStep, string> = { G: 'mm °C⁻¹', C: 'mm', gamma: '°C⁻¹', dGamma: '°C⁻¹' };

export function setEntry(step: string, v: number): void {
  const g = useGame.getState();
  useGame.setState({
    calc: { ...g.calc, entered: { ...g.calc.entered, [step]: v } },
    feedback: null,
  });
}

/** Check all steps; the first check is what counts for the score. */
export function checkNow(): void {
  const g = useGame.getState();
  const exp = expectedCalc(g);
  if (!exp) return;
  const line = lineCalc(g)!;
  const res = checkCalc(g.calc.entered, exp, line);
  const first = g.calc.checks === 0;
  if (first) {
    if (!res.ok.G || !res.ok.C || !res.ok.gamma) addMistake('calc_error');
    if (!res.ok.dGamma) addMistake('error_calc_error');
  }
  useGame.setState({
    calc: {
      ...g.calc,
      checks: g.calc.checks + 1,
      firstWrong: first ? res.firstWrong : g.calc.firstWrong,
      firstCorrect: first ? res.correct : g.calc.firstCorrect,
      help: help.after('calc', res.ok),
      // the result from the student's own line
      gamma: Number(line.gamma.toPrecision(4)),
      dGamma: Number(line.dGamma.toPrecision(3)),
    },
    feedback: help.feedback(res.firstWrong < 0, 'calc.allRight'),
  });
}

function specs(et: ReturnType<typeof useExpT>) {
  return CALC_STEPS.map((id) => ({
    id,
    label: et(`calc.${id}` as Exp25Key),
    unit: UNIT[id],
    // the line's intercept C is below zero here (teen tester round 10)
    signed: id === 'C',
  }));
}

function Panel() {
  const et = useExpT();
  return (
    <HelpedSteps
      help={help}
      part="calc"
      steps={specs(et)}
      relation={(id, n) => relationOf(et(`calc.wrong.${id}` as Exp25Key, { n }))}
      onEnter={setEntry}
      onCheck={checkNow}
    />
  );
}

const fmt = (v: number) => Number(v.toPrecision(4)).toString();
/** three significant figures written out (0.00412, not 4.12e-3: students copy it) */
const plain = (v: number) => {
  const d = Math.max(0, 2 - Math.floor(Math.log10(Math.abs(v) || 1)));
  return v.toFixed(Math.min(d, 8));
};

function Notebook() {
  const et = useExpT();
  const graph = useGame((s) => s.graph);
  const atm = useGame((s) => s.readings.atmosphere?.value);
  return (
    <div className="notebook" data-testid="notebook">
      <h3>{et('calc.lineTitle')}</h3>
      <dl className="nb-grid">
        {graph.p1 && (
          <div className="nb-row">
            <dt>P₁ (x₁, y₁)</dt>
            <dd>
              ({fmt(graph.p1.x)}, {fmt(graph.p1.y)})
            </dd>
          </div>
        )}
        {graph.p2 && (
          <div className="nb-row">
            <dt>P₂ (x₂, y₂)</dt>
            <dd>
              ({fmt(graph.p2.x)}, {fmt(graph.p2.y)})
            </dd>
          </div>
        )}
        {graph.dG !== null && (
          <div className="nb-row">
            <dt>ΔG</dt>
            <dd data-testid="dG">{plain(graph.dG)} mm °C⁻¹</dd>
          </div>
        )}
        {graph.dC !== null && (
          <div className="nb-row">
            <dt>ΔC</dt>
            <dd data-testid="dC">{plain(graph.dC)} mm</dd>
          </div>
        )}
      </dl>
      <p className="muted small">{et('calc.dGNote')}</p>
      <h3>{et('calc.formulaTitle')}</h3>
      {atm !== undefined && (
        <p className="formula" data-testid="nb-atm">
          {et('table.atm')} h = {atm.toFixed(1)} mm · Δh = {D_ATMOSPHERE} mm
        </p>
      )}
      <Formulas
        help={help}
        part="calc"
        lines={[
          [FORMULA.law],
          [FORMULA.pressure],
          [FORMULA.line],
          ...FORMULA.calc.map((l, i): FormulaLine => [l, CALC_STEPS[i]!]),
        ]}
      />
    </div>
  );
}

export const calcStage: StageModule = {
  id: 'calc',
  camera: 'overview',
  titleKey: 'stage.calc.title',
  instrKey: 'stage.calc.instr',
  hintKey: 'stage.calc.hint',
  beforeNext: () => help.next('calc', checkNow),
  useWaitingFor: () => {
    const et = useExpT();
    const checked = useGame((s) => s.calc.checks > 0);
    return checked ? null : { key: 'wait.calc', vars: { check: et('calc.check') } };
  },
  autoFill: () => {
    for (const s of CALC_STEPS) {
      const exp = expectedCalc();
      if (!exp) return;
      setEntry(s, round(s, exp[s]));
    }
    checkNow();
  },
  review: (et) => {
    const g = useGame.getState();
    const exp = expectedCalc(g);
    const right = lineCalc(g);
    if (!exp || !right) return [];
    return reviewSteps(specs(et), {
      entered: g.calc.entered,
      ok: checkCalc(g.calc.entered, exp, right).ok,
      right,
      round,
      why: (id, n) => et(`calc.wrong.${id}`, { n }),
    });
  },
  Panel,
  Overlay: Notebook,
};
