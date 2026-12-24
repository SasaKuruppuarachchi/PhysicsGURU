import type { StageModule } from '../../../engine/stages';
import { reviewSteps } from '../../../engine/review';
import { addMistake, useGame } from '../game';
import { useExpT, type Exp26Key } from '../i18n';
import { CALC_STEPS, CONFIG, FORMULA, type CalcStep } from '../content';
import { checkCalc } from '../analysis';
import { HelpedSteps } from '../../../ui/HelpedSteps';
import { Formulas, type FormulaLine } from '../../../ui/Formulas';
import { relationOf } from '../../../engine/relation';
import { expected, help, round } from '../help';

const UNIT: Record<CalcStep, string> = {
  sampleMass: 'g',
  waterMass: 'g',
  sampleFall: '°C',
  waterRise: '°C',
  S: 'J kg⁻¹ K⁻¹',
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
  const exp = expected();
  if (!exp) return;
  const res = checkCalc(g.calc.entered, exp);
  const first = g.calc.checks === 0;
  if (first) {
    if (CALC_STEPS.slice(0, 5).some((s) => !res.ok[s])) addMistake('calc_error');
    if (!res.ok.dS) addMistake('error_calc_error');
  }
  useGame.setState({
    calc: {
      ...g.calc,
      checks: g.calc.checks + 1,
      firstWrong: first ? res.firstWrong : g.calc.firstWrong,
      firstCorrect: first ? res.correct : g.calc.firstCorrect,
      help: help.after('calc', res.ok),
      S: exp.S,
      dS: exp.dS,
    },
    feedback: help.feedback(res.firstWrong < 0, 'calc.allRight'),
  });
}

function specs(et: ReturnType<typeof useExpT>) {
  return CALC_STEPS.map((id) => ({ id, label: et(`calc.${id}` as Exp26Key), unit: UNIT[id] }));
}

function Panel() {
  const et = useExpT();
  return (
    <HelpedSteps
      help={help}
      part="calc"
      steps={specs(et)}
      relation={(id, n) => relationOf(et(`calc.wrong.${id}` as Exp26Key, { n }))}
      onEnter={setEntry}
      onCheck={checkNow}
    />
  );
}

function Notebook() {
  const et = useExpT();
  const r = useGame((s) => s.readings);
  const graph = useGame((s) => s.graph);
  const formula = useGame((s) => s.calc.errorFormula);
  const row = (k: string, v: number | null | undefined, u: string, d = 2) => (
    <div className="nb-row" key={k}>
      <dt>{k}</dt>
      <dd>{v === null || v === undefined ? '—' : `${v.toFixed(d)} ${u}`}</dd>
    </div>
  );
  return (
    <div className="notebook" data-testid="notebook">
      <h3>{et('calc.readingsTitle')}</h3>
      <dl className="nb-grid">
        {row('m₁', r.m1?.value, 'g')}
        {row('m₂', r.m2?.value, 'g')}
        {row('m₃', r.m3?.value, 'g')}
        {row('θR', r.thetaR?.value, '°C', 1)}
        {row('θs', r.thetaS, '°C', 1)}
        {row('θ₁', graph.theta1, '°C', 1)}
        {row('θ₂', graph.theta2, '°C')}
        {row('θm', graph.thetaM, '°C')}
      </dl>
      <h3>{et('calc.formulaTitle')}</h3>
      <Formulas help={help} part="calc" lines={[[FORMULA.main, 'S']]} />
      <p className="formula small">{FORMULA.constants}</p>
      <h3>{et('calc.errorTitle')}</h3>
      <Formulas
        help={help}
        part="calc"
        small
        lines={(formula === 'sheet' ? FORMULA.sheet : FORMULA.corrected).map((l): FormulaLine => [
          l,
          'dS',
        ])}
      />
      <p className="formula small">{FORMULA.uncertainties}</p>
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
  enter: () => {
    const g = useGame.getState();
    if (g.calc.errorFormula !== CONFIG.errorFormula)
      useGame.setState({ calc: { ...g.calc, errorFormula: CONFIG.errorFormula } });
  },
  useWaitingFor: () => {
    const et = useExpT();
    const checked = useGame((s) => s.calc.checks > 0);
    return checked ? null : { key: 'wait.calc', vars: { check: et('calc.check') } };
  },
  autoFill: () => {
    const exp = expected();
    if (!exp) return;
    for (const s of CALC_STEPS) setEntry(s, round(s, exp[s]));
    checkNow();
  },
  review: (et) => {
    const g = useGame.getState();
    const right = expected();
    if (!right) return [];
    return reviewSteps(specs(et), {
      entered: g.calc.entered,
      ok: checkCalc(g.calc.entered, right).ok,
      right,
      round,
      why: (id) => et(`calc.wrong.${id}`),
    });
  },
  Panel,
  Overlay: Notebook,
};
