import type { StageModule } from '../../../engine/stages';
import { reviewSteps } from '../../../engine/review';
import { addMistake, useGame } from '../game';
import { useExpT, type Exp35Key } from '../i18n';
import { HelpedSteps } from '../../../ui/HelpedSteps';
import { Formulas } from '../../../ui/Formulas';
import { relationOf } from '../../../engine/relation';
import { help, round } from '../help';
import { FORMULA, RATIO_STEPS, type RatioStep } from '../content';
import { abLengths, checkRatios, ratiosExpected } from '../analysis';

export function setRatioEntry(step: string, v: number): void {
  const r = useGame.getState().ratios;
  useGame.setState({ ratios: { ...r, entered: { ...r.entered, [step]: v } }, feedback: null });
}

export function checkRatiosNow(): void {
  const g = useGame.getState();
  const res = checkRatios(g.ratios.entered, g);
  const exp = ratiosExpected(g);
  const first = g.ratios.checks === 0;
  if (first) {
    if (!res.ok.a || !res.ok.b) addMistake('calc_error');
    if (!res.ok.dA || !res.ok.dB) addMistake('error_calc_error');
  }
  useGame.setState({
    ratios: {
      ...g.ratios,
      checks: g.ratios.checks + 1,
      firstCorrect: first ? res.correct : g.ratios.firstCorrect,
      help: help.after('ratios', res.ok),
      a: exp ? Number(exp.a.toPrecision(4)) : null,
      dA: exp ? Number(exp.dA.toPrecision(2)) : null,
      b: exp ? Number(exp.b.toPrecision(4)) : null,
      dB: exp ? Number(exp.dB.toPrecision(2)) : null,
    },
    feedback: help.feedback(res.correct === RATIO_STEPS.length, 'ratios.right'),
  });
}

/** Next opens once every step is right or unlocked; in an exam once checked. */
export function ratiosFilled(g = useGame.getState()): boolean {
  return help.on(g) ? help.filled('ratios', g) : g.ratios.checks > 0;
}

const UNIT: Record<RatioStep, string> = { a: '', dA: '', b: '', dB: '' };

function specs(et: ReturnType<typeof useExpT>) {
  return RATIO_STEPS.map((id) => ({ id, label: et(`ratios.${id}`), unit: UNIT[id] }));
}

function Panel() {
  const et = useExpT();
  return (
    <HelpedSteps
      help={help}
      part="ratios"
      steps={specs(et)}
      relation={(id) => relationOf(et(`ratios.wrong.${id}` as Exp35Key))}
      lockRight
      onEnter={setRatioEntry}
      onCheck={checkRatiosNow}
    />
  );
}

const f1 = (v: number | null) => (v === null ? '—' : v.toFixed(1));

function Notebook() {
  const et = useExpT();
  const g = useGame();
  const { l1, l2, l1p, l2p } = abLengths(g);
  return (
    <div className="notebook" data-testid="notebook">
      <h3>{et('ratios.readingsTitle')}</h3>
      <dl className="nb-grid">
        <div className="nb-row">
          <dt>(a) l₁ · l₂</dt>
          <dd>
            {f1(l1)} cm · {f1(l2)} cm
          </dd>
        </div>
        <div className="nb-row">
          <dt>(b) l₁′ · l₂′</dt>
          <dd>
            {f1(l1p)} cm · {f1(l2p)} cm
          </dd>
        </div>
      </dl>
      <h3>{et('calc.formulaTitle')}</h3>
      <p className="formula">{FORMULA.balance}</p>
      <p className="muted">{et('formula.k')}</p>
      <Formulas
        help={help}
        part="ratios"
        lines={[
          [FORMULA.a[0]!, 'a'],
          [FORMULA.a[1]!, 'dA'],
          [FORMULA.b[0]!, 'b'],
          [FORMULA.b[1]!, 'dB'],
          [FORMULA.dl],
        ]}
      />
      {[...FORMULA.a, ...FORMULA.b, FORMULA.dl].map((l) => (
        <p className="formula" key={l}>
          {l}
        </p>
      ))}
    </div>
  );
}

export const ratiosStage: StageModule = {
  id: 'ratios',
  camera: 'overview',
  titleKey: 'stage.ratios.title',
  instrKey: 'stage.ratios.instr',
  hintKey: 'stage.ratios.hint',
  useWaitingFor: () => {
    const et = useExpT();
    const filled = useGame((s) => ratiosFilled(s));
    const checked = useGame((s) => s.ratios.checks > 0);
    if (filled) return null;
    return checked ? 'help.waitRight' : { key: 'wait.ratios', vars: { check: et('calc.check') } };
  },
  autoFill: () => {
    for (const s of RATIO_STEPS) {
      const exp = ratiosExpected();
      if (!exp) return;
      setRatioEntry(s, round(s, exp[s]));
    }
    checkRatiosNow();
  },
  review: (et) => {
    const g = useGame.getState();
    const right = ratiosExpected({ ...g, ratios: { ...g.ratios, entered: {} } });
    if (!right) return [];
    return reviewSteps(specs(et), {
      entered: g.ratios.entered,
      ok: checkRatios(g.ratios.entered, g).ok,
      right,
      round,
      why: (id) => et(`ratios.wrong.${id}`),
    });
  },
  Panel,
  Overlay: Notebook,
};
