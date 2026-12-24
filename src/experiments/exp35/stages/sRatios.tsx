import type { StageModule } from '../../../engine/stages';
import { reviewSteps } from '../../../engine/review';
import { addMistake, useGame } from '../game';
import { useExpT } from '../i18n';
import { CalcSteps } from '../../../ui/CalcSteps';
import { FORMULA, RATIO_STEPS, type RatioStep } from '../content';
import { abLengths, checkRatios, ratiosExpected } from '../analysis';
import { roundedTooFar } from '../../../engine/rounding';

/** Practice mode may move on after this many checks even if a step is still wrong. */
const GIVE_AFTER = 2;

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
  const wrong = RATIO_STEPS.find((s) => !res.ok[s]);
  const v = wrong ? g.ratios.entered[wrong] : undefined;
  const rounded = wrong && exp ? roundedTooFar(v, exp[wrong]) : false;
  useGame.setState({
    ratios: {
      ...g.ratios,
      checks: g.ratios.checks + 1,
      firstCorrect: first ? res.correct : g.ratios.firstCorrect,
      a: exp ? Number(exp.a.toPrecision(4)) : null,
      dA: exp ? Number(exp.dA.toPrecision(2)) : null,
      b: exp ? Number(exp.b.toPrecision(4)) : null,
      dB: exp ? Number(exp.dB.toPrecision(2)) : null,
    },
    feedback: !wrong
      ? { key: 'ratios.right', tone: 'ok' }
      : rounded
        ? { key: 'table.moreFigures', tone: 'warn', vars: { v: v! } }
        : { key: `ratios.wrong.${wrong}`, tone: 'warn' },
  });
}

export function ratiosFilled(g = useGame.getState()): boolean {
  const res = checkRatios(g.ratios.entered, g);
  return (
    RATIO_STEPS.every((s) => res.ok[s]) ||
    g.ratios.checks >= GIVE_AFTER ||
    (g.mode === 'exam' && g.ratios.checks > 0)
  );
}

const UNIT: Record<RatioStep, string> = { a: '', dA: '', b: '', dB: '' };

function specs(et: ReturnType<typeof useExpT>) {
  return RATIO_STEPS.map((id) => ({ id, label: et(`ratios.${id}`), unit: UNIT[id] }));
}

function Panel() {
  const et = useExpT();
  const ratios = useGame((s) => s.ratios);
  const mode = useGame((s) => s.mode);
  const res = ratios.checks > 0 ? checkRatios(ratios.entered) : null;
  const locked = ratiosFilled() && ratios.checks > 0;
  // locked with a step still wrong: the right values, so the student can see what they were (T27)
  const right = ratiosExpected({ ...useGame.getState(), ratios: { ...ratios, entered: {} } });
  const missed =
    locked && res && right && mode === 'practice' ? RATIO_STEPS.filter((s) => !res.ok[s]) : [];
  const fig = (s: RatioStep) => right![s].toPrecision(s === 'a' || s === 'b' ? 4 : 2);
  return (
    <>
      <CalcSteps
        steps={specs(et)}
        entered={ratios.entered}
        marks={res && mode === 'practice' ? res.ok : null}
        locked={locked}
        onEnter={setRatioEntry}
        onCheck={checkRatiosNow}
      />
      {missed.length > 0 && (
        <p className="muted" data-testid="ratios-answers">
          {et('ratios.answers', {
            list: missed.map((s) => `${et(`ratios.${s}`)} = ${fig(s)}`).join(' · '),
          })}
        </p>
      )}
    </>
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
    return filled ? null : { key: 'wait.ratios', vars: { check: et('calc.check') } };
  },
  autoFill: () => {
    for (const s of RATIO_STEPS) {
      const exp = ratiosExpected();
      if (!exp) return;
      setRatioEntry(s, Number(exp[s].toPrecision(s === 'a' || s === 'b' ? 4 : 2)));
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
      round: (id, v) => Number(v.toPrecision(id === 'a' || id === 'b' ? 4 : 2)),
      why: (id) => et(`ratios.wrong.${id}`),
    });
  },
  Panel,
  Overlay: Notebook,
};
