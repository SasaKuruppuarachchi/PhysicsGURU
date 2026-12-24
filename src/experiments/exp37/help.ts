/** The hints of sheet 37 (D88). */
import { createHelp } from '../../engine/stepHelp';
import { gradientOf, interceptOf, num } from '../../engine/helpNumbers';
import { useGame } from './game';
import { CALC_STEPS, TABLE_STEPS, Y_SCALE, type CalcStep, type TableStep } from './content';
import { expectedCalc, handColumn, tableExpected } from './analysis';

export const round = (step: string, v: number): number =>
  Number(v.toPrecision(step === 'dr' ? 3 : 4));

export const help = createHelp({
  session: useGame,
  parts: {
    table: {
      steps: () => TABLE_STEPS,
      want: (s) => tableExpected()?.[s as TableStep],
      round,
      nudge: () => 'hint.recip.1',
      numbers: (s) => {
        const c = handColumn();
        return s === 'invR' ? `1 ÷ ${num(c?.R)} = ?` : `${Y_SCALE} ÷ ${num(c?.l?.value)} = ?`;
      },
    },
    calc: {
      steps: () => CALC_STEPS,
      want: (s) => expectedCalc()?.[s as CalcStep],
      round,
      nudge: (s) => (s === 'dr' ? 'hint.relErr.1' : s === 'r' ? 'hint.fromLine.1' : `hint.${s}.1`),
      numbers: (s) => {
        const { graph, calc } = useGame.getState();
        const e = calc.entered;
        if (s === 'G') return gradientOf(graph.p1, graph.p2);
        if (s === 'C') return interceptOf(graph.p1, e.G);
        if (s === 'r') return `${num(e.G)} ÷ ${num(e.C)} = ?`;
        return `${num(e.r)} × (${num(graph.dG, 3)} ÷ ${num(e.G)} + ${num(graph.dC, 3)} ÷ ${num(e.C)}) = ?`;
      },
    },
  },
});
