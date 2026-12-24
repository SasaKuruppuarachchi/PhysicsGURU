/** The hints of sheet 32 (D88). */
import { createHelp } from '../../engine/stepHelp';
import { num, par } from '../../engine/helpNumbers';
import { useGame } from './game';
import { CALC_STEPS, CONFIG, type CalcStep } from './content';
import { expectedCalc, R1 } from './analysis';

const FIGURES: Record<string, number> = { G: 4, C: 4, r: 3, E: 4, dr: 2, dE: 2 };
export const round = (step: string, v: number): number => Number(v.toPrecision(FIGURES[step] ?? 4));

export const help = createHelp({
  session: useGame,
  parts: {
    calc: {
      steps: () => CALC_STEPS,
      want: (s) => expectedCalc()?.[s as CalcStep],
      round,
      nudge: (s) =>
        s === 'dr' || s === 'dE'
          ? 'hint.relErr.1'
          : s === 'r' || s === 'E'
            ? 'hint.fromLine.1'
            : `hint.${s}.1`,
      numbers: (s) => {
        const { graph, calc } = useGame.getState();
        const { p1, p2, dG, dC } = graph;
        const e = calc.entered;
        const G = num(e.G === undefined ? undefined : Math.abs(e.G));
        switch (s) {
          case 'G':
            return `(${num(p1?.y)} − ${par(p2?.y)}) ÷ (${num(p2?.x)} − ${par(p1?.x)}) = ?`;
          case 'C':
            return `${num(p1?.y)} + ${G} × ${par(p1?.x)} = ?`;
          case 'r':
            return `1 ÷ ${G} − ${R1} = ?`;
          case 'E':
            return `${num(e.C)} ÷ ${G} ÷ 1000 = ?`;
          case 'dr':
            return CONFIG.drFormula === 'exact'
              ? `${num(dG)} ÷ (${G} × ${G}) = ?`
              : `${num(e.r)} × ${num(dG)} ÷ ${G} = ?`;
          default:
            return `(${num(dC)} ÷ ${num(e.C)} + ${num(dG)} ÷ ${G}) × ${num(e.E)} = ?`;
        }
      },
    },
  },
});
