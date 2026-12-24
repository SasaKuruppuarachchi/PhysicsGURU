/** The hints of sheet 30 (D88). */
import { createHelp } from '../../engine/stepHelp';
import { meanOf, num } from '../../engine/helpNumbers';
import { DEW_READING_ERROR } from '../../sim/dewCalc';
import { toTableTemp } from '../../sim/vapour';
import { useGame } from './game';
import { CALC_STEPS, stepKind, type CalcStep } from './content';
import { expectedSteps } from './analysis';

export function expected() {
  return expectedSteps(useGame.getState().readings);
}

export const round = (step: string, v: number): number =>
  Number(v.toFixed(stepKind(step as CalcStep) === 'pressure' ? 3 : 2));

/** the steps each one is worked from */
const NEEDS: Partial<Record<string, CalcStep[]>> = {
  dT: ['T'],
  dTheta: ['theta'],
  Pd: ['T'],
  Ps: ['theta'],
  RH: ['Pd', 'Ps'],
  PdHi: ['T', 'dT'],
  PsHi: ['theta', 'dTheta'],
  RH1: ['PdHi', 'PsHi'],
  PdLo: ['T', 'dT'],
  PsLo: ['theta', 'dTheta'],
  RH2: ['PdLo', 'PsLo'],
  dRH: ['RH', 'RH1', 'RH2'],
};

/** steps with the same hints */
const LIKE: Partial<Record<string, string>> = {
  T: 'mean',
  theta: 'mean',
  PdHi: 'shift',
  PsHi: 'shift',
  PdLo: 'shift',
  PsLo: 'shift',
  RH1: 'RH',
  RH2: 'RH',
};
export const hintOf = (step: string): string => LIKE[step] ?? step;

export const help = createHelp({
  session: useGame,
  parts: {
    calc: {
      steps: () => CALC_STEPS,
      want: (s) => expected()?.steps[s as CalcStep],
      round,
      needs: (s) => NEEDS[s] ?? [],
      nudge: (s) => `hint.${hintOf(s)}.1`,
      numbers: (s) => {
        const g = useGame.getState();
        const e = g.calc.entered;
        const { theta1, theta2, trials } = g.readings;
        const mean = (k: 'T1' | 'T2') => {
          const xs = trials.filter((t) => t.T1 && t.T2).map((t) => t[k]!.value);
          return xs.reduce((a, b) => a + b, 0) / xs.length;
        };
        const error = (a: number | undefined, b: number | undefined, m: number | undefined) =>
          `(${DEW_READING_ERROR} ÷ ${num(a)} + ${DEW_READING_ERROR} ÷ ${num(b)}) × ${num(m)} = ?`;
        const rh = (d: string, s: string) => `${num(e[d])} ÷ ${num(e[s])} × 100 = ?`;
        switch (s) {
          case 'T':
            return meanOf([mean('T1'), mean('T2')]);
          case 'theta':
            return meanOf([theta1?.value, theta2?.value]);
          case 'dT':
            return error(mean('T1'), mean('T2'), e.T);
          case 'dTheta':
            return error(theta1?.value, theta2?.value, e.theta);
          case 'RH':
            return rh('Pd', 'Ps');
          case 'RH1':
            return rh('PdHi', 'PsHi');
          case 'RH2':
            return rh('PdLo', 'PsLo');
          case 'dRH':
            return `(|${num(e.RH)} − ${num(e.RH1)}| + |${num(e.RH)} − ${num(e.RH2)}|) ÷ 2 = ?`;
          default: {
            const at = expected()?.lookupAt[s as CalcStep];
            return `${at === undefined ? '?' : toTableTemp(at).toFixed(1)} °C → ? kPa`;
          }
        }
      },
    },
  },
});
