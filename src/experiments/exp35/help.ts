/** The hints of sheet 35 (D88). */
import { createHelp } from '../../engine/stepHelp';
import { gradientOf, num } from '../../engine/helpNumbers';
import { DL } from '../../sim/potCalc';
import { useGame } from './game';
import { CALC_STEPS, RATIO_STEPS, type CalcStep, type RatioStep } from './content';
import { abLengths, expectedCalc, ratiosExpected } from './analysis';

/** the errors to two figures, the rest to four */
export const round = (step: string, v: number): number =>
  Number(v.toPrecision(step.startsWith('d') ? 2 : 4));

export const help = createHelp({
  session: useGame,
  parts: {
    ratios: {
      steps: () => RATIO_STEPS,
      want: (s) => ratiosExpected()?.[s as RatioStep],
      round,
      nudge: (s) => (s === 'dA' || s === 'dB' ? 'hint.relErr.1' : `hint.${s}.1`),
      numbers: (s) => {
        const g = useGame.getState();
        const e = g.ratios.entered;
        const { l1, l2, l1p, l2p } = abLengths(g);
        const diff = `(${num(l1p)} − ${num(l2p)})`;
        if (s === 'a') return `${num(l1)} ÷ ${num(l2)} = ?`;
        if (s === 'dA') return `(${DL} ÷ ${num(l1)} + ${DL} ÷ ${num(l2)}) × ${num(e.a)} = ?`;
        if (s === 'b') return `${num(l1p)} ÷ ${diff} = ?`;
        return `(${DL} ÷ ${num(l1p)} + ${2 * DL} ÷ ${diff}) × ${num(e.b)} = ?`;
      },
    },
    calc: {
      steps: () => CALC_STEPS,
      want: (s) => expectedCalc()?.[s as CalcStep],
      round,
      nudge: (s) => (s === 'dRatio' ? 'hint.relErr.1' : `hint.${s}.1`),
      numbers: (s) => {
        const { graph, calc } = useGame.getState();
        const e = calc.entered;
        if (s === 'G') return gradientOf(graph.p1, graph.p2);
        if (s === 'ratio') return `1 ÷ (1 − ${num(e.G)}) = ?`;
        return `${num(graph.dG)} ÷ (1 − ${num(e.G)}) × ${num(e.ratio)} = ?`;
      },
    },
  },
});
