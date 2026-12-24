/** The hints of sheets 22(i) and 22(ii) (D88). */
import { createHelp } from '../../engine/stepHelp';
import { gradientOf, interceptOf, num, par } from '../../engine/helpNumbers';
import { useGame } from './game';
import { CALC_STEPS, TABLE_STEPS, type CalcStep, type TableStep } from './content';
import { expectedCalc, handColumn, tableExpected, vSigned } from './analysis';

/** significant figures of a right answer */
const FIGURES: Record<string, number> = { df: 3 };
export const round = (step: string, v: number): number => Number(v.toPrecision(FIGURES[step] ?? 4));

export const help = createHelp({
  session: useGame,
  parts: {
    table: {
      steps: () => TABLE_STEPS,
      want: (s) => tableExpected()?.[s as TableStep],
      round,
      numbers: (s) => {
        const c = handColumn();
        return `100 ÷ ${s === 'invU' ? num(c?.u?.value) : par(c ? vSigned(c) : null)} = ?`;
      },
    },
    calc: {
      steps: () => CALC_STEPS,
      want: (s) => expectedCalc()?.[s as CalcStep],
      round,
      nudge: (s) => (s === 'df' ? 'hint.relErr.1' : s === 'f' ? 'hint.fromLine.1' : `hint.${s}.1`),
      numbers: (s) => {
        const { graph, calc } = useGame.getState();
        const e = calc.entered;
        if (s === 'G') return gradientOf(graph.p1, graph.p2);
        if (s === 'C') return interceptOf(graph.p1, e.G);
        if (s === 'f') return `100 ÷ ${par(e.C)} = ?`;
        return `${num(Math.abs(e.f ?? NaN))} × ${num(graph.dC, 3)} ÷ ${num(Math.abs(e.C ?? NaN))} = ?`;
      },
    },
  },
});
