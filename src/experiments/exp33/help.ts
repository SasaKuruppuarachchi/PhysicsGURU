/** The hints of sheet 33 (D88). */
import { createHelp } from '../../engine/stepHelp';
import { gradientOf, interceptOf, num } from '../../engine/helpNumbers';
import { useGame } from './game';
import { CALC_STEPS, type CalcStep } from './content';
import { expectedCalc, tableExpected } from './analysis';

export const TABLE_STEPS = ['invRp', 'invL'] as const;
type TableStep = (typeof TABLE_STEPS)[number];

const FIGURES: Record<string, number> = { C: 3, dR: 3 };
export const round = (step: string, v: number): number => Number(v.toPrecision(FIGURES[step] ?? 4));

export const help = createHelp({
  session: useGame,
  parts: {
    table: {
      steps: () => TABLE_STEPS,
      want: (s) => tableExpected()?.[s as TableStep],
      round,
      nudge: () => 'hint.recip.1',
      numbers: (s) => {
        const first = useGame.getState().readings.trials.find((t) => t.l);
        return `1 ÷ ${num(s === 'invRp' ? first?.Rp : first?.l?.value)} = ?`;
      },
    },
    calc: {
      steps: () => CALC_STEPS,
      want: (s) => expectedCalc()?.[s as CalcStep],
      round,
      nudge: (s) => (s === 'dR' ? 'hint.relErr.1' : s === 'R' ? 'hint.fromLine.1' : `hint.${s}.1`),
      numbers: (s) => {
        const { graph, calc } = useGame.getState();
        const e = calc.entered;
        if (s === 'G') return gradientOf(graph.p1, graph.p2);
        if (s === 'C') return interceptOf(graph.p1, e.G);
        if (s === 'R') return `100 × ${num(e.G)} = ?`;
        return `${num(graph.dG)} ÷ ${num(e.G)} × ${num(e.R)} = ?`;
      },
    },
  },
});
