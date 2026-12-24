import type { StageModule } from '../../../engine/stages';
import { reviewSteps } from '../../../engine/review';
import { addMistake, plannedTrials, useGame } from '../game';
import { useExpT, type Exp31Key } from '../i18n';
import { FORMULA, calcSteps } from '../content';
import { checkCalc } from '../analysis';
import { HelpedSteps } from '../../../ui/HelpedSteps';
import { Formulas, type FormulaLine } from '../../../ui/Formulas';
import { relationOf } from '../../../engine/relation';
import { expected, help, isKi, round } from '../help';

const UNITS: Record<string, string> = { D: 'mm', area: 'mm²', flow: 'g s⁻¹' };
const unit = (id: string) => UNITS[id] ?? 'W m⁻¹ K⁻¹';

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
  const exp = expected();
  if (!exp) return;
  const steps = calcSteps(plannedTrials());
  const res = checkCalc(g.calc.entered, exp, steps);
  const first = g.calc.checks === 0;
  if (first) {
    if (steps.some((s) => s !== 'dk' && !res.ok[s])) addMistake('calc_error');
    if (!res.ok.dk) addMistake('error_calc_error');
  }
  useGame.setState({
    calc: {
      ...g.calc,
      checks: g.calc.checks + 1,
      firstWrong: first ? res.firstWrong : g.calc.firstWrong,
      firstCorrect: first ? res.correct : g.calc.firstCorrect,
      help: help.after('calc', res.ok),
      ks: exp.ks,
      k: exp.k,
      dk: exp.dk,
    },
    feedback: help.feedback(res.firstWrong < 0, 'calc.allRight'),
  });
}

function label(et: ReturnType<typeof useExpT>, id: string): string {
  return isKi(id) ? et('calc.ki', { i: id.slice(1) }) : et(`calc.${id}` as Exp31Key);
}

function specs(et: ReturnType<typeof useExpT>) {
  return calcSteps(plannedTrials()).map((id) => ({ id, label: label(et, id), unit: unit(id) }));
}

function Panel() {
  const et = useExpT();
  return (
    <HelpedSteps
      help={help}
      part="calc"
      steps={specs(et)}
      relation={(id, n) =>
        relationOf(
          isKi(id)
            ? et('calc.wrong.ki', { n, i: id.slice(1) })
            : et(`calc.wrong.${id}` as Exp31Key, { n }),
        )
      }
      onEnter={setEntry}
      onCheck={checkNow}
    />
  );
}

function Notebook() {
  const et = useExpT();
  const r = useGame((s) => s.readings);
  const steps = calcSteps(plannedTrials());
  // the equation is one for every trial
  const each = steps.filter(isKi);
  const f = (v: number | undefined, d = 2) => (v === undefined ? '—' : v.toFixed(d));
  return (
    <div className="notebook" data-testid="notebook">
      <h3>{et('calc.readingsTitle')}</h3>
      <dl className="nb-grid">
        {r.D.map((x, i) => (
          <div className="nb-row" key={i}>
            <dt>D{'₁₂₃₄'[i]}</dt>
            <dd>{f(x?.value)} mm</dd>
          </div>
        ))}
        <div className="nb-row">
          <dt>d</dt>
          <dd>{f(r.d?.value, r.d?.by === 'rule' ? 0 : 2)} mm</dd>
        </div>
        <div className="nb-row">
          <dt>m₁</dt>
          <dd>{f(r.m1?.value)} g</dd>
        </div>
      </dl>
      <table className="nb-table">
        <thead>
          <tr>
            <th scope="col">{et('calc.trial')}</th>
            <th scope="col">θ₁</th>
            <th scope="col">θ₂</th>
            <th scope="col">θ₃</th>
            <th scope="col">θ₄</th>
            <th scope="col">t (s)</th>
            <th scope="col">m₂ (g)</th>
          </tr>
        </thead>
        <tbody>
          {r.trials.map((t, i) => (
            <tr key={i}>
              <td>{i + 1}</td>
              <td>{f(t.theta1?.value, 1)}</td>
              <td>{f(t.theta2?.value, 1)}</td>
              <td>{f(t.theta3?.value, 1)}</td>
              <td>{f(t.theta4?.value, 1)}</td>
              <td>{f(t.t?.value, 1)}</td>
              <td>{f(t.m2?.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted small">{et('calc.tempUnit')}</p>
      <h3>{et('calc.formulaTitle')}</h3>
      <Formulas
        help={help}
        part="calc"
        lines={[
          [FORMULA.main, ...each],
          [FORMULA.solved, ...each],
        ]}
      />
      <p className="formula small">{FORMULA.constants}</p>
      <h3>{et('calc.errorTitle')}</h3>
      <Formulas
        help={help}
        part="calc"
        small
        lines={
          steps.includes('meanK')
            ? [
                [FORMULA.meanDeviation[0]!, 'meanK'],
                [FORMULA.meanDeviation[1]!, 'dk'],
              ]
            : FORMULA.sheet.map((l): FormulaLine => [l, 'dk'])
        }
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
    const exp = expected();
    if (!exp) return;
    for (const s of calcSteps(plannedTrials())) setEntry(s, round(s, exp.steps[s]!));
    checkNow();
  },
  review: (et) => {
    const g = useGame.getState();
    const exp = expected();
    if (!exp) return [];
    return reviewSteps(specs(et), {
      entered: g.calc.entered,
      ok: checkCalc(g.calc.entered, exp, calcSteps(plannedTrials())).ok,
      right: exp.steps,
      round,
      why: (id, n) =>
        isKi(id) ? et('calc.wrong.ki', { n, i: id.slice(1) }) : et(`calc.wrong.${id}`, { n }),
    });
  },
  Panel,
  Overlay: Notebook,
};
