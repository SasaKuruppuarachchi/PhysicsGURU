/** The hints of sheet 34 (D88). */
import { createHelp } from '../../engine/stepHelp';
import { gradientOf, interceptOf, meanOf, num } from '../../engine/helpNumbers';
import { useGame } from './game';
import { CALC_STEPS, type CalcStep } from './content';
import { expectedCalc, handColumn, tableExpected } from './analysis';

export const TABLE_STEPS = ['meanL', 'Rtheta'] as const;
type TableStep = (typeof TABLE_STEPS)[number];

export const round = (step: string, v: number): number =>
  Number(v.toPrecision(step === 'dAlpha' ? 3 : 4));

export const help = createHelp({
  session: useGame,
  parts: {
    table: {
      steps: () => TABLE_STEPS,
      want: (s) => tableExpected()?.[s as TableStep],
      round: (s, v) => Number(s === 'meanL' ? v.toFixed(2) : v.toPrecision(5)),
      needs: (s) => (s === 'Rtheta' ? ['meanL'] : []),
      nudge: (s) => (s === 'meanL' ? 'hint.mean.1' : `hint.${s}.1`),
      numbers: (s) => {
        const c = handColumn();
        if (s === 'meanL') return meanOf(c?.down ? [c.up.l, c.down.l] : [c?.up.l]);
        const l = num(useGame.getState().table.entered.meanL);
        return `${num(c?.up.R)} × ${l} ÷ (100 − ${l}) = ?`;
      },
    },
    calc: {
      steps: () => CALC_STEPS,
      want: (s) => expectedCalc()?.[s as CalcStep],
      round,
      nudge: (s) =>
        s === 'dAlpha' ? 'hint.relErr.1' : s === 'alpha' ? 'hint.fromLine.1' : `hint.${s}.1`,
      numbers: (s) => {
        const { graph, calc } = useGame.getState();
        const e = calc.entered;
        if (s === 'G') return gradientOf(graph.p1, graph.p2);
        if (s === 'C') return interceptOf(graph.p1, e.G);
        if (s === 'alpha') return `${num(e.G)} ÷ ${num(e.C)} = ?`;
        return `${num(e.alpha)} × (${num(graph.dG, 3)} ÷ ${num(e.G)} + ${num(graph.dC, 3)} ÷ ${num(e.C)}) = ?`;
      },
    },
  },
});
