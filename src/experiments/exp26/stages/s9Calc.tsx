import { useState } from 'react';
import type { StageModule } from '../../../engine/stages';
import { addMistake, useGame } from '../game';
import { useExpT, type Exp26Key } from '../i18n';
import { enLang } from '../../../i18n/translator';
import { CALC_STEPS, CONFIG, FORMULA, type CalcStep } from '../content';
import { calcInputs, checkCalc, expectedSteps } from '../analysis';
import { NumPad } from '../../../ui/NumPad';

const UNIT: Record<CalcStep, string> = {
  sampleMass: 'g',
  waterMass: 'g',
  sampleFall: '°C',
  waterRise: '°C',
  S: 'J kg⁻¹ K⁻¹',
  dS: 'J kg⁻¹ K⁻¹',
};

function expected() {
  const g = useGame.getState();
  const x = calcInputs(g.readings, g.graph.thetaM);
  return x ? expectedSteps(x, g.calc.errorFormula) : null;
}

export function setEntry(step: CalcStep, v: number): void {
  const g = useGame.getState();
  useGame.setState({ calc: { ...g.calc, entered: { ...g.calc.entered, [step]: v } } });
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
      S: exp.S,
      dS: exp.dS,
    },
    feedback:
      res.firstWrong < 0
        ? { key: 'calc.allRight', tone: 'ok' }
        : { key: `calc.wrong.${CALC_STEPS[res.firstWrong]}`, tone: 'warn' },
  });
}

function fmt(v: number | undefined): string {
  return v === undefined ? '—' : String(v);
}

function Panel() {
  const et = useExpT();
  const calc = useGame((s) => s.calc);
  const mode = useGame((s) => s.mode);
  const [active, setActive] = useState<CalcStep | null>(null);
  const [value, setValue] = useState('');
  const locked = mode === 'exam' && calc.checks > 0;
  const exp = calc.checks > 0 ? expected() : null;
  const res = exp ? checkCalc(calc.entered, exp) : null;

  if (active)
    return (
      <NumPad
        label={et(`calc.${active}` as Exp26Key)}
        unit={UNIT[active]}
        value={value}
        maxLength={9}
        onChange={setValue}
        submitLabel={et('reading.confirm')}
        deleteLabel={et('numpad.del')}
        onSubmit={() => {
          const v = Number(value);
          if (!value || !Number.isFinite(v)) return;
          setEntry(active, v);
          useGame.setState({ feedback: null });
          setActive(null);
          setValue('');
        }}
      />
    );

  const all = CALC_STEPS.every((s) => calc.entered[s] !== undefined);
  return (
    <div className="stack">
      <ol className="calc-steps">
        {CALC_STEPS.map((s, i) => {
          const mark = res && mode === 'practice' ? (res.ok[s] ? '✓' : '✗') : null;
          return (
            <li key={s} className={mark ? (mark === '✓' ? 'ok' : 'bad') : undefined}>
              <span className="calc-label">{et(`calc.${s}` as Exp26Key)}</span>
              <button
                className="btn small calc-value"
                data-testid={`calc-${s}`}
                disabled={locked}
                aria-label={`${i + 1}. ${et(`calc.${s}` as Exp26Key)}`}
                onClick={() => {
                  setValue(calc.entered[s] !== undefined ? String(calc.entered[s]) : '');
                  setActive(s);
                }}
              >
                {fmt(calc.entered[s])} <small>{UNIT[s]}</small>
              </button>
              {mark && (
                <span
                  className="calc-mark"
                  aria-label={mark === '✓' ? et('calc.markRight') : et('calc.markWrong')}
                >
                  {mark}
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <button
        className="btn primary"
        data-testid="calc-check"
        {...enLang(et('calc.check'))}
        disabled={!all || locked}
        onClick={checkNow}
      >
        {et('calc.check')}
      </button>
    </div>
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
      <p className="formula">{FORMULA.main}</p>
      <p className="formula small">{FORMULA.constants}</p>
      <h3>{et('calc.errorTitle')}</h3>
      {(formula === 'sheet' ? FORMULA.sheet : FORMULA.corrected).map((l) => (
        <p className="formula small" key={l}>
          {l}
        </p>
      ))}
      <p className="formula small">{FORMULA.uncertainties}</p>
    </div>
  );
}

const ROUND: Record<CalcStep, number> = {
  sampleMass: 100,
  waterMass: 100,
  sampleFall: 100,
  waterRise: 100,
  S: 10,
  dS: 10,
};

export const calcStage: StageModule = {
  id: 'calc',
  camera: 'overview',
  titleKey: 'stage.calc.title',
  instrKey: 'stage.calc.instr',
  hintKey: 'stage.calc.hint',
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
    for (const s of CALC_STEPS) setEntry(s, Math.round(exp[s] * ROUND[s]) / ROUND[s]);
    checkNow();
  },
  Panel,
  Overlay: Notebook,
};
