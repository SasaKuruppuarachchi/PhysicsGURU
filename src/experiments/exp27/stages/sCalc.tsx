import type { StageModule } from '../../../engine/stages';
import { reviewSteps } from '../../../engine/review';
import { meanDeviation } from '../../../sim/trials';
import { addMistake, useGame } from '../game';
import { useExpT, type Exp27Key } from '../i18n';
import { CALC_STEPS, CONFIG, FORMULA, type CalcStep } from '../content';
import { checkCalc, expectedCalc, massesOf, sValues, tangentMinutes } from '../analysis';
import { HelpedSteps } from '../../../ui/HelpedSteps';
import { Formulas } from '../../../ui/Formulas';
import { relationOf } from '../../../engine/relation';
import { help, round } from '../help';

const UNIT: Record<CalcStep, string> = {
  mw: 'g',
  ml: 'g',
  ratio: '',
  s1: 'J kg⁻¹ K⁻¹',
  mean: 'J kg⁻¹ K⁻¹',
  dS: 'J kg⁻¹ K⁻¹',
};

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
  if (!expectedCalc(g)) return;
  const ok = checkCalc(g.calc.entered);
  const firstWrong = CALC_STEPS.findIndex((s) => !ok[s]);
  const correct = CALC_STEPS.filter((s) => ok[s]).length;
  const first = g.calc.checks === 0;
  if (first) {
    if (!ok.mw || !ok.ml || !ok.ratio || !ok.s1 || !ok.mean) addMistake('calc_error');
    if (!ok.dS) addMistake('error_calc_error');
  }
  // the result from the student's own tangents
  const md = meanDeviation(sValues(g).filter((x): x is number => x !== null));
  useGame.setState({
    calc: {
      ...g.calc,
      checks: g.calc.checks + 1,
      firstWrong: first ? firstWrong : g.calc.firstWrong,
      firstCorrect: first ? correct : g.calc.firstCorrect,
      help: help.after('calc', ok),
      Ss: sValues(g).map((x) => (x === null ? 0 : Math.round(x))),
      S: md ? Math.round(md.mean) : null,
      dS: md ? Math.round(md.meanDeviation) : null,
    },
    feedback: help.feedback(firstWrong < 0, 'calc.allRight'),
  });
}

function specs(et: ReturnType<typeof useExpT>) {
  return CALC_STEPS.map((id) => ({ id, label: et(`calc.${id}` as Exp27Key), unit: UNIT[id] }));
}

function Panel() {
  const et = useExpT();
  return (
    <HelpedSteps
      help={help}
      part="calc"
      steps={specs(et)}
      relation={(id, n) => relationOf(et(`calc.wrong.${id}` as Exp27Key, { n }))}
      onEnter={setEntry}
      onCheck={checkNow}
    />
  );
}

/** The student's numbers to work from: masses, the tangent times, and s_l at the other θ′. */
function Notebook() {
  const et = useExpT();
  const g = useGame();
  const ms = massesOf(g);
  const ss = sValues(g);
  const r = g.readings;
  return (
    <div className="notebook" data-testid="notebook">
      <h3>{et('calc.readingsTitle')}</h3>
      {ms && (
        <p className="tabular">
          m = {ms.m.toFixed(2)} g · m₁ = {ms.m1.toFixed(2)} g · m₂ = {ms.m2.toFixed(2)} g
        </p>
      )}
      {r.room1 && r.room2 && (
        <p className="tabular">
          θ′ = {r.room1.value.toFixed(1)} °C · θ″ = {r.room2.value.toFixed(1)} °C
        </p>
      )}
      <table className="nb-table">
        <thead>
          <tr>
            <th>θ (°C)</th>
            <th>t_w (min)</th>
            <th>t_l (min)</th>
            <th>s_l (J kg⁻¹ K⁻¹)</th>
          </tr>
        </thead>
        <tbody>
          {g.graph.tangents.map((tg, i) => (
            <tr key={tg.theta}>
              <td>{tg.theta}</td>
              <td>{tangentMinutes(tg.w)?.toFixed(2) ?? '…'}</td>
              <td>{tangentMinutes(tg.l)?.toFixed(2) ?? '…'}</td>
              <td>{i === 0 ? '?' : ss[i] != null ? Math.round(ss[i]!) : '…'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted small">
        {et('calc.othersNote', { h: 2 * CONFIG.halfRange, first: CONFIG.thetas[0]! })}
      </p>
      <h3>{et('calc.formulaTitle')}</h3>
      <Formulas
        help={help}
        part="calc"
        lines={[
          [FORMULA.rate],
          [FORMULA.tangent],
          [FORMULA.main, 's1'],
          [FORMULA.solved, 's1'],
          [FORMULA.mean, 'mean'],
          [FORMULA.error, 'dS'],
        ]}
      />
      <p className="muted small">{FORMULA.constants}</p>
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
    const exp = expectedCalc();
    if (!exp) return;
    for (const s of CALC_STEPS) setEntry(s, round(s, exp[s]));
    checkNow();
  },
  review: (et) => {
    const g = useGame.getState();
    const right = expectedCalc(g);
    if (!right) return [];
    return reviewSteps(specs(et), {
      entered: g.calc.entered,
      ok: checkCalc(g.calc.entered),
      right,
      round,
      why: (id, n) => et(`calc.wrong.${id}`, { n }),
    });
  },
  Panel,
  Overlay: Notebook,
};
