/** The hints of sheet 25 (D88). */
import { createHelp } from '../../engine/stepHelp';
import { gradientOf, interceptOf, num, par } from '../../engine/helpNumbers';
import { useGame, type GameState } from './game';
import { CALC_STEPS, type CalcStep } from './content';
import {
  D_ATMOSPHERE,
  expectedCalc,
  handTrials,
  tableExpected,
  TABLE_STEPS,
  type TableStep,
} from './analysis';

/** the steps asked in the table: h′ only when this column has a falling reading */
export function tableSteps(g: GameState = useGame.getState()): TableStep[] {
  const exp = tableExpected(g);
  return TABLE_STEPS.filter((s) => s !== 'hDash' || (exp && exp.hDash !== null));
}

export const round = (step: string, v: number): number =>
  Number(v.toPrecision(step === 'dGamma' ? 3 : 4));

export const help = createHelp({
  session: useGame,
  parts: {
    table: {
      steps: tableSteps,
      want: (s) => tableExpected()?.[s as TableStep],
      round: (_, v) => Number(v.toFixed(1)),
      needs: (s) => (s === 'hTheta' ? ['h', 'hDash'] : []),
      nudge: (s) => (s === 'hTheta' ? 'hint.mean.1' : 'hint.h.1'),
      numbers: (s) => {
        const g = useGame.getState();
        const t = handTrials(g);
        const P = num(g.readings.pointer?.value);
        const e = g.table.entered;
        if (s === 'h') return `${num(t?.up.m?.value)} − ${P} = ?`;
        if (s === 'hDash') return `${num(t?.down?.m?.value)} − ${P} = ?`;
        return t?.down ? `(${num(e.h)} + ${par(e.hDash)}) ÷ 2 = ?` : `hθ = h = ${num(e.h)}`;
      },
    },
    calc: {
      steps: () => CALC_STEPS,
      want: (s) => expectedCalc()?.[s as CalcStep],
      round,
      nudge: (s) => (s === 'dGamma' ? 'hint.relErr.1' : `hint.${s}.1`),
      numbers: (s) => {
        const g = useGame.getState();
        const { p1, p2, dG, dC } = g.graph;
        const e = g.calc.entered;
        if (s === 'G') return gradientOf(p1, p2);
        if (s === 'C') return interceptOf(p1, e.G);
        const p0 = `(${num(g.readings.atmosphere?.value)} + ${par(e.C)})`;
        if (s === 'gamma') return `${num(e.G)} ÷ ${p0} = ?`;
        return `${num(e.gamma)} × (${num(dG, 3)} ÷ ${num(e.G)} + ${D_ATMOSPHERE} ÷ ${p0} + ${num(dC, 3)} ÷ ${p0}) = ?`;
      },
    },
  },
});
