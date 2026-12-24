/** The hints of sheet 29 (D88). */
import { createHelp } from '../../engine/stepHelp';
import { meanOf, num, spreadOf } from '../../engine/helpNumbers';
import { STEAM_CONSTANTS } from '../../sim/steamProcedure';
import { plannedTrials, useGame } from './game';
import { calcSteps, CONFIG } from './content';
import { expectedSteps, trialInputs } from './analysis';

const steps = () => calcSteps(plannedTrials());

export function expected() {
  return expectedSteps(useGame.getState().readings, plannedTrials(), CONFIG.errorMethod);
}

const isMass = (step: string) => step === 'waterMass' || step === 'steamMass';
const isL = (step: string) => /^L\d$/.test(step);

export const round = (step: string, v: number): number => Number(v.toFixed(isMass(step) ? 2 : 0));

export const help = createHelp({
  session: useGame,
  parts: {
    calc: {
      steps,
      want: (s) => expected()?.steps[s],
      round,
      needs: (s) => {
        if (s === 'L1') return ['waterMass', 'steamMass'];
        if (s === 'meanL') return steps().filter(isL);
        return s === 'dL' ? steps().filter((x) => isL(x) || x === 'meanL') : [];
      },
      nudge: (s) =>
        isMass(s)
          ? 'hint.massDiff.1'
          : isL(s)
            ? 'hint.Li.1'
            : s === 'meanL'
              ? 'hint.mean.1'
              : steps().includes('meanL')
                ? 'hint.spread.1'
                : 'hint.relErr.1',
      numbers: (s) => {
        const g = useGame.getState();
        const e = g.calc.entered;
        const x = trialInputs(g.readings, isL(s) ? Number(s.slice(1)) - 1 : 0);
        if (!x) return '?';
        const n = (v: number | undefined) => num(v, 5);
        const [m1, m2, m3, t1, t2] = [x.m1, x.m2, x.m3, x.theta1, x.theta2].map(n);
        const { Sw, Sc } = STEAM_CONSTANTS;
        const all = steps()
          .filter(isL)
          .map((k) => e[k]);
        if (s === 'waterMass') return `${m2} − ${m1} = ?`;
        if (s === 'steamMass') return `${m3} − ${m2} = ?`;
        if (isL(s))
          return `(${m1} × ${Sc} + (${m2} − ${m1}) × ${Sw}) × (${t2} − ${t1}) ÷ (${m3} − ${m2}) − ${Sw} × (100 − ${t2}) = ?`;
        if (s === 'meanL') return meanOf(all);
        if (steps().includes('meanL')) return spreadOf(e.meanL, all);
        return `${n(e.L1)} × (0.01 ÷ ${m1} + 0.2 ÷ (${t2} − ${t1}) + 0.02 ÷ (${m2} − ${m1}) + 0.04 ÷ (${m3} − ${m2}) + 0.1 ÷ (100 − ${t2})) = ?`;
      },
    },
  },
});
