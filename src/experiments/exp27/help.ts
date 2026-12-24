/** The hints of sheet 27 (D88). */
import { createHelp } from '../../engine/stepHelp';
import { meanOf, num, spreadOf } from '../../engine/helpNumbers';
import { useGame } from './game';
import { CALC_STEPS, S_CALORIMETER, S_WATER, type CalcStep } from './content';
import { expectedCalc, massesOf, sValues, tangentMinutes } from './analysis';

export const round = (_: string, v: number): number => Number(v.toPrecision(5));

const NUDGE: Partial<Record<string, string>> = {
  mw: 'hint.massDiff.1',
  ml: 'hint.massDiff.1',
  mean: 'hint.mean.1',
  dS: 'hint.spread.1',
};

export const help = createHelp({
  session: useGame,
  parts: {
    calc: {
      steps: () => CALC_STEPS,
      want: (s) => expectedCalc()?.[s as CalcStep],
      round,
      needs: (s) => (s === 'mean' ? ['mw', 'ml', 'ratio', 's1'] : []),
      nudge: (s) => NUDGE[s] ?? `hint.${s}.1`,
      numbers: (s) => {
        const g = useGame.getState();
        const ms = massesOf(g);
        const first = g.graph.tangents[0];
        const e = g.calc.entered;
        const n = (v: number | null | undefined) => num(v, 5);
        // the first from the student's own step, the others as in the notebook
        const all = sValues(g).map((x, i) => (i === 0 ? e.s1 : x === null ? null : Math.round(x)));
        switch (s) {
          case 'mw':
            return `${n(ms?.m1)} − ${n(ms?.m)} = ?`;
          case 'ml':
            return `${n(ms?.m2)} − ${n(ms?.m)} = ?`;
          case 'ratio':
            return `${n(tangentMinutes(first?.l ?? null))} ÷ ${n(tangentMinutes(first?.w ?? null))} = ?`;
          case 's1': {
            const cal = `${n(ms?.m)} × ${S_CALORIMETER}`;
            return `((${cal} + ${n(e.mw)} × ${S_WATER}) × ${n(e.ratio)} − ${cal}) ÷ ${n(e.ml)} = ?`;
          }
          case 'mean':
            return meanOf(all);
          default:
            return spreadOf(e.mean, all);
        }
      },
    },
  },
});
