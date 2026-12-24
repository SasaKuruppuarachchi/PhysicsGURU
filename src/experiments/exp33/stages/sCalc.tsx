import type { StageModule } from '../../../engine/stages';
import { reviewSteps } from '../../../engine/review';
import { addMistake, useGame } from '../game';
import { useExpT, type Exp33Key } from '../i18n';
import { CALC_STEPS, FORMULA, type CalcStep } from '../content';
import { checkCalc, expectedCalc } from '../analysis';
import { CalcSteps } from '../../../ui/CalcSteps';

const UNIT: Record<CalcStep, string> = { G: 'Ω cm⁻¹', C: 'cm⁻¹', R: 'Ω', dR: 'Ω' };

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
  const res = checkCalc(g.calc.entered, exp);
  const first = g.calc.checks === 0;
  if (first) {
    if (!res.ok.G || !res.ok.C || !res.ok.R) addMistake('calc_error');
    if (!res.ok.dR) addMistake('error_calc_error');
  }
  const wrong = CALC_STEPS[res.firstWrong];
  // the result from the student's own line
  const line = expectedCalc({ ...g, calc: { ...g.calc, entered: {} } })!;
  useGame.setState({
    calc: {
      ...g.calc,
      checks: g.calc.checks + 1,
      firstWrong: first ? res.firstWrong : g.calc.firstWrong,
      firstCorrect: first ? res.correct : g.calc.firstCorrect,
      R: Math.round(line.R * 1000) / 1000,
      dR: Math.round(line.dR * 1000) / 1000,
    },
    feedback:
      res.firstWrong < 0
        ? { key: 'calc.allRight', tone: 'ok' }
        : { key: `calc.wrong.${wrong}`, tone: 'warn', vars: { n: res.firstWrong + 1 } },
  });
}

function specs(et: ReturnType<typeof useExpT>) {
  return CALC_STEPS.map((id) => ({ id, label: et(`calc.${id}` as Exp33Key), unit: UNIT[id] }));
}

function Panel() {
  const et = useExpT();
  const calc = useGame((s) => s.calc);
  const mode = useGame((s) => s.mode);
  const exp = calc.checks > 0 ? expectedCalc() : null;
  const res = exp ? checkCalc(calc.entered, exp) : null;
  return (
    <CalcSteps
      steps={specs(et)}
      entered={calc.entered}
      marks={res && mode === 'practice' ? res.ok : null}
      locked={mode === 'exam' && calc.checks > 0}
      onEnter={setEntry}
      onCheck={checkNow}
    />
  );
}

const fmt = (v: number) => Number(v.toPrecision(4)).toString();

function Notebook() {
  const et = useExpT();
  const graph = useGame((s) => s.graph);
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
            <dd data-testid="dG">{fmt(graph.dG)} Ω cm⁻¹</dd>
          </div>
        )}
      </dl>
      <p className="muted small">{et('calc.dGNote')}</p>
      <h3>{et('calc.formulaTitle')}</h3>
      <p className="formula">{FORMULA.bridge}</p>
      <p className="formula">{FORMULA.line}</p>
      {FORMULA.calc.map((l) => (
        <p className="formula" key={l}>
          {l}
        </p>
      ))}
    </div>
  );
}

const ROUND: Record<CalcStep, number> = { G: 4, C: 3, R: 4, dR: 3 };

export const calcStage: StageModule = {
  id: 'calc',
  camera: 'overview',
  titleKey: 'stage.calc.title',
  instrKey: 'stage.calc.instr',
  hintKey: 'stage.calc.hint',
  useWaitingFor: () => {
    const et = useExpT();
    const checked = useGame((s) => s.calc.checks > 0);
    return checked ? null : { key: 'wait.calc', vars: { check: et('calc.check') } };
  },
  autoFill: () => {
    for (const s of CALC_STEPS) {
      const exp = expectedCalc();
      if (!exp) return;
      setEntry(s, Number(exp[s].toPrecision(ROUND[s])));
    }
    checkNow();
  },
  review: (et) => {
    const g = useGame.getState();
    const exp = expectedCalc(g);
    const right = expectedCalc({ ...g, calc: { ...g.calc, entered: {} } });
    if (!exp || !right) return [];
    return reviewSteps(specs(et), {
      entered: g.calc.entered,
      ok: checkCalc(g.calc.entered, exp).ok,
      right,
      round: (id, v) => Number(v.toPrecision(ROUND[id as CalcStep])),
      why: (id, n) => et(`calc.wrong.${id}`, { n }),
    });
  },
  Panel,
  Overlay: Notebook,
};
