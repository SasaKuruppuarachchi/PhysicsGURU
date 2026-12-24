import type { StageModule } from '../../../engine/stages';
import { reviewSteps } from '../../../engine/review';
import { addMistake, useGame } from '../game';
import { useExpT, type Exp32Key } from '../i18n';
import { CALC_STEPS, CONFIG, FORMULA, type CalcStep } from '../content';
import { R1, checkCalc, expectedCalc, lineCalc } from '../analysis';
import { CalcSteps } from '../../../ui/CalcSteps';

const UNIT: Record<CalcStep, string> = {
  G: 'Ω⁻¹',
  C: 'mA',
  r: 'Ω',
  E: 'V',
  dr: 'Ω',
  dE: 'V',
};

export function setEntry(step: string, v: number): void {
  const g = useGame.getState();
  useGame.setState({
    calc: { ...g.calc, entered: { ...g.calc.entered, [step]: v } },
    feedback: null,
  });
}

const r4 = (x: number) => Math.round(x * 10000) / 10000;

/** Check all steps; the first check is what counts for the score. */
export function checkNow(): void {
  const g = useGame.getState();
  const exp = expectedCalc(g);
  if (!exp) return;
  const res = checkCalc(g.calc.entered, exp, lineCalc(g));
  const first = g.calc.checks === 0;
  if (first) {
    if (!res.ok.G || !res.ok.C || !res.ok.r || !res.ok.E) addMistake('calc_error');
    if (!res.ok.dr || !res.ok.dE) addMistake('error_calc_error');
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
      r: r4(line.r),
      dr: r4(line.dr),
      E: r4(line.E),
      dE: r4(line.dE),
    },
    feedback:
      res.firstWrong < 0
        ? { key: 'calc.allRight', tone: 'ok' }
        : { key: `calc.wrong.${wrong}`, tone: 'warn', vars: { n: res.firstWrong + 1 } },
  });
}

function specs(et: ReturnType<typeof useExpT>) {
  return CALC_STEPS.map((id) => ({
    id,
    label: et(
      (id === 'dr' && CONFIG.drFormula === 'sheet' ? 'calc.drSheet' : `calc.${id}`) as Exp32Key,
    ),
    unit: UNIT[id],
  }));
}

function Panel() {
  const et = useExpT();
  const calc = useGame((s) => s.calc);
  const mode = useGame((s) => s.mode);
  const exp = calc.checks > 0 ? expectedCalc() : null;
  const res = exp ? checkCalc(calc.entered, exp, lineCalc()) : null;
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
/** three significant figures written out (0.00126, not 1.26e-3: students copy it) */
const plain = (v: number) => {
  const d = Math.max(0, 2 - Math.floor(Math.log10(Math.abs(v) || 1)));
  return v.toFixed(Math.min(d, 8));
};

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
              ({fmt(graph.p1.x)} mV, {fmt(graph.p1.y)} mA)
            </dd>
          </div>
        )}
        {graph.p2 && (
          <div className="nb-row">
            <dt>P₂ (x₂, y₂)</dt>
            <dd>
              ({fmt(graph.p2.x)} mV, {fmt(graph.p2.y)} mA)
            </dd>
          </div>
        )}
        <div className="nb-row">
          <dt>R₁</dt>
          <dd>{R1} Ω</dd>
        </div>
        {graph.dG !== null && (
          <div className="nb-row">
            <dt>ΔG</dt>
            <dd data-testid="dG">{plain(graph.dG)} Ω⁻¹</dd>
          </div>
        )}
        {graph.dC !== null && (
          <div className="nb-row">
            <dt>ΔC</dt>
            <dd data-testid="dC">{fmt(graph.dC)} mA</dd>
          </div>
        )}
      </dl>
      <p className="muted small">{et('calc.dGNote')}</p>
      <h3>{et('calc.formulaTitle')}</h3>
      <p className="formula">{FORMULA.circuit}</p>
      <p className="formula">{FORMULA.line}</p>
      {FORMULA.calc.map((l) => (
        <p className="formula" key={l}>
          {l}
        </p>
      ))}
    </div>
  );
}

const ROUND: Record<CalcStep, number> = { G: 4, C: 4, r: 3, E: 4, dr: 2, dE: 2 };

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
    const right = lineCalc(g);
    if (!exp || !right) return [];
    return reviewSteps(specs(et), {
      entered: g.calc.entered,
      ok: checkCalc(g.calc.entered, exp, right).ok,
      right,
      round: (id, v) => Number(v.toPrecision(ROUND[id as CalcStep])),
      why: (id, n) => et(`calc.wrong.${id}`, { n }),
    });
  },
  Panel,
  Overlay: Notebook,
};
