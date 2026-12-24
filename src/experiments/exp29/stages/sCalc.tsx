import type { StageModule } from '../../../engine/stages';
import { reviewSteps } from '../../../engine/review';
import { addMistake, plannedTrials, useGame } from '../game';
import { useExpT, type Exp29Key } from '../i18n';
import { CONFIG, FORMULA, calcSteps } from '../content';
import { checkCalc, expectedSteps } from '../analysis';
import { CalcSteps } from '../../../ui/CalcSteps';

const unit = (id: string) => (id === 'waterMass' || id === 'steamMass' ? 'g' : 'J kg⁻¹');

function expected() {
  return expectedSteps(useGame.getState().readings, plannedTrials(), CONFIG.errorMethod);
}

export function setEntry(step: string, v: number): void {
  const g = useGame.getState();
  useGame.setState({ calc: { ...g.calc, entered: { ...g.calc.entered, [step]: v } } });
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
    if (steps.some((s) => s !== 'dL' && !res.ok[s])) addMistake('calc_error');
    if (!res.ok.dL) addMistake('error_calc_error');
  }
  const wrong = steps[res.firstWrong];
  useGame.setState({
    calc: {
      ...g.calc,
      checks: g.calc.checks + 1,
      firstWrong: first ? res.firstWrong : g.calc.firstWrong,
      firstCorrect: first ? res.correct : g.calc.firstCorrect,
      Ls: exp.Ls,
      L: exp.L,
      dL: exp.dL,
    },
    feedback:
      res.firstWrong < 0
        ? { key: 'calc.allRight', tone: 'ok' }
        : {
            key: wrong && /^L\d$/.test(wrong) ? 'calc.wrong.Li' : `calc.wrong.${wrong}`,
            tone: 'warn',
            vars: { n: res.firstWrong + 1, i: wrong?.slice(1) ?? '' },
          },
  });
}

function label(et: ReturnType<typeof useExpT>, id: string): string {
  return /^L\d$/.test(id) ? et('calc.Li', { i: id.slice(1) }) : et(`calc.${id}` as Exp29Key);
}

function specs(et: ReturnType<typeof useExpT>) {
  return calcSteps(plannedTrials()).map((id) => ({ id, label: label(et, id), unit: unit(id) }));
}

function Panel() {
  const et = useExpT();
  const calc = useGame((s) => s.calc);
  const mode = useGame((s) => s.mode);
  const steps = calcSteps(plannedTrials());
  const exp = calc.checks > 0 ? expected() : null;
  const res = exp ? checkCalc(calc.entered, exp, steps) : null;
  return (
    <CalcSteps
      steps={specs(et)}
      entered={calc.entered}
      marks={res && mode === 'practice' ? res.ok : null}
      locked={mode === 'exam' && calc.checks > 0}
      onEnter={(id, v) => {
        setEntry(id, v);
        useGame.setState({ feedback: null });
      }}
      onCheck={checkNow}
    />
  );
}

function Notebook() {
  const et = useExpT();
  const r = useGame((s) => s.readings);
  const f = (v: number | undefined, d = 2) => (v === undefined ? '—' : v.toFixed(d));
  return (
    <div className="notebook" data-testid="notebook">
      <h3>{et('calc.readingsTitle')}</h3>
      <dl className="nb-grid">
        <div className="nb-row">
          <dt>m₁</dt>
          <dd>{f(r.m1?.value)} g</dd>
        </div>
        <div className="nb-row">
          <dt>θ′</dt>
          <dd>{f(r.room?.value, 1)} °C</dd>
        </div>
      </dl>
      <table className="nb-table">
        <thead>
          <tr>
            <th scope="col">{et('calc.trial')}</th>
            <th scope="col">m₂ (g)</th>
            <th scope="col">m₃ (g)</th>
            <th scope="col">θ₁ (°C)</th>
            <th scope="col">θ₂ (°C)</th>
          </tr>
        </thead>
        <tbody>
          {r.trials.map((t, i) => (
            <tr key={i}>
              <td>{i + 1}</td>
              <td>{f(t.m2?.value)}</td>
              <td>{f(t.m3?.value)}</td>
              <td>{f(t.theta1?.value, 1)}</td>
              <td>{f(t.theta2?.value, 1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3>{et('calc.formulaTitle')}</h3>
      <p className="formula">{FORMULA.main}</p>
      <p className="formula small">{FORMULA.solved}</p>
      <p className="formula small">{FORMULA.constants}</p>
      <h3>{et('calc.errorTitle')}</h3>
      {(calcSteps(plannedTrials()).includes('meanL') ? FORMULA.meanDeviation : FORMULA.sheet).map(
        (l) => (
          <p className="formula small" key={l}>
            {l}
          </p>
        ),
      )}
    </div>
  );
}

const ROUND = (id: string) => (id === 'waterMass' || id === 'steamMass' ? 100 : 1);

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
    const exp = expected();
    if (!exp) return;
    for (const s of calcSteps(plannedTrials()))
      setEntry(s, Math.round(exp.steps[s]! * ROUND(s)) / ROUND(s));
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
      round: (id, v) => Math.round(v * ROUND(id)) / ROUND(id),
      why: (id, n) =>
        /^L\d$/.test(id)
          ? et('calc.wrong.Li', { n, i: id.slice(1) })
          : et(`calc.wrong.${id}`, { n }),
    });
  },
  Panel,
  Overlay: Notebook,
};
