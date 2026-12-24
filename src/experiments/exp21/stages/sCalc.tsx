/**
 * The calculation, step by step (angles in degrees and minutes on the pad), with the readings
 * and the formulas in the notebook. 21(i): θ′, θ″, 2A, A. 21(ii): d₁, d₂, d_m, n.
 */
import type { StageModule } from '../../../engine/stages';
import { reviewSteps } from '../../../engine/review';
import { HelpedSteps } from '../../../ui/HelpedSteps';
import { Formulas } from '../../../ui/Formulas';
import { relationOf } from '../../../engine/relation';
import { fmtDM } from '../../../sim/spectroCalc';
import { addMistake, useGame } from '../game';
import { help, round } from '../help';
import { useExpT, type Exp21Key } from '../i18n';
import { FORMULA, variant, type Position } from '../content';
import { checkCalc, expectedCalc, resultOf, steps } from '../analysis';

const ANGLE = new Set(['t1', 't2', 'twoA', 'A', 'd1', 'd2', 'dm']);

export function setCalc(step: string, v: number): void {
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
  if (first && res.firstWrong >= 0) addMistake('calc_error');
  const r = resultOf(g);
  useGame.setState({
    calc: {
      ...g.calc,
      checks: g.calc.checks + 1,
      firstWrong: first ? res.firstWrong : g.calc.firstWrong,
      firstCorrect: first ? res.correct : g.calc.firstCorrect,
      help: help.after('calc', res.ok),
      result: r === null ? null : Number(r.toFixed(variant() === 'i' ? 2 : 5)),
    },
    feedback: help.feedback(res.firstWrong < 0, 'calc.allRight'),
  });
}

function specs(et: ReturnType<typeof useExpT>) {
  return steps().map((id) => ({
    id,
    label: et(`calc.${id}` as Exp21Key),
    unit: '',
    angle: ANGLE.has(id),
  }));
}

function Panel() {
  const et = useExpT();
  return (
    <HelpedSteps
      help={help}
      part="calc"
      steps={specs(et)}
      relation={(id, n) =>
        variant() === 'i'
          ? et(`hint.${id}.2` as Exp21Key)
          : relationOf(et(`calc.wrong.${id}` as Exp21Key, { n }))
      }
      onEnter={setCalc}
      onCheck={checkNow}
    />
  );
}

const NAMES: Record<Position, [string, string]> = { Q: ['θ₁', 'θ₂'], P: ['θ₃', 'θ₄'] };

function Notebook() {
  const et = useExpT();
  const r = useGame((s) => s.readings);
  // practice only, with the relation (the second hint): the exam leaves the 360° to the student
  const practice = useGame((s) => s.mode === 'practice');
  useGame((s) => s.calc.help);
  const told = (...ids: string[]) => practice && ids.some((s) => help.open('calc', s));
  const givenA = useGame((s) => s.procedure.givenA);
  const v = variant();
  const cell = (min: number | undefined) => (min === undefined ? '—' : fmtDM(min));
  // the vernier passed 360° from P to Q: its reading at Q is the smaller
  const crossed = (a: number | undefined, b: number | undefined) =>
    a !== undefined && b !== undefined && b < a;
  return (
    <div className="notebook" data-testid="notebook">
      <h3>{et('calc.readingsTitle')}</h3>
      <table className="nb-table">
        <thead>
          <tr>
            <th>{et('calc.position')}</th>
            <th>V₁</th>
            <th>V₂</th>
          </tr>
        </thead>
        <tbody>
          {(['Q', 'P'] as const).map((p) => (
            <tr key={p}>
              <td>{et(`calc.pos.${p}` as Exp21Key)}</td>
              <td data-testid={`nb-${p}-1`}>
                {NAMES[p][0]} = {cell(r[p].v1?.value)}
              </td>
              <td data-testid={`nb-${p}-2`}>
                {NAMES[p][1]} = {cell(r[p].v2?.value)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {told('t1', 'd1') && crossed(r.P.v1?.value, r.Q.v1?.value) && (
        <p className="muted small" data-testid="nb-crossed">
          {et('calc.crossedV1')}
        </p>
      )}
      {told('t2', 'd2') && crossed(r.P.v2?.value, r.Q.v2?.value) && (
        <p className="muted small">{et('calc.crossedV2')}</p>
      )}
      {v === 'ii' && givenA !== null && (
        <p data-testid="nb-givenA">{et('calc.givenA', { a: fmtDM(givenA) })}</p>
      )}
      <h3>{et('calc.formulaTitle')}</h3>
      <Formulas
        help={help}
        part="calc"
        lines={
          v === 'i'
            ? [
                [FORMULA.turned, 't1'],
                [FORMULA.turned2, 't2'],
                [FORMULA.twoA, 'twoA'],
                [FORMULA.A, 'A'],
              ]
            : [
                [FORMULA.d1, 'd1'],
                [FORMULA.d2, 'd2'],
                [FORMULA.dm, 'dm'],
                [FORMULA.n, 'n'],
              ]
        }
      />
      <p className="muted small">{et('calc.angleNote')}</p>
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
    for (const s of steps()) {
      const exp = expectedCalc();
      if (!exp) return;
      const x = exp[s]!;
      setCalc(s, round(s, x));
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
      round,
      why: (id, n) => et(`calc.wrong.${id}`, { n }),
    });
  },
  Panel,
  Overlay: Notebook,
};
