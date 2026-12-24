/** The hints of sheet 26 (D88). */
import { createHelp } from '../../engine/stepHelp';
import { num } from '../../engine/helpNumbers';
import { DEFAULT_UNCERTAINTIES as U } from '../../sim/calc';
import { useGame } from './game';
import { CALC_STEPS, type CalcStep } from './content';
import { calcInputs, CONSTANTS, expectedSteps } from './analysis';

export function expected() {
  const g = useGame.getState();
  const x = calcInputs(g.readings, g.graph.thetaM);
  return x ? expectedSteps(x, g.calc.errorFormula) : null;
}

export const round = (step: string, v: number): number =>
  Number(v.toFixed(step === 'S' || step === 'dS' ? 1 : 2));

const NUDGE: Partial<Record<string, string>> = {
  sampleMass: 'hint.massDiff.1',
  waterMass: 'hint.massDiff.1',
  dS: 'hint.relErr.1',
};

export const help = createHelp({
  session: useGame,
  parts: {
    calc: {
      steps: () => CALC_STEPS,
      want: (s) => expected()?.[s as CalcStep],
      round,
      needs: (s) =>
        s === 'S'
          ? ['sampleMass', 'waterMass', 'sampleFall', 'waterRise']
          : s === 'dS'
            ? ['S']
            : [],
      nudge: (s) => NUDGE[s] ?? `hint.${s}.1`,
      numbers: (s) => {
        const g = useGame.getState();
        const x = calcInputs(g.readings, g.graph.thetaM);
        if (!x) return '?';
        const e = g.calc.entered;
        const n = (v: number | undefined) => num(v, 5);
        const { Sw, Sc } = CONSTANTS;
        const heat = `(${n(e.waterMass)} × ${Sw} + ${n(x.m1)} × ${Sc})`;
        if (s === 'sampleMass') return `${n(x.m3)} − ${n(x.m2)} = ?`;
        if (s === 'waterMass') return `${n(x.m2)} − ${n(x.m1)} = ?`;
        if (s === 'sampleFall') return `${n(x.thetaS)} − ${n(x.thetaM)} = ?`;
        if (s === 'waterRise') return `${n(x.thetaM)} − ${n(x.thetaR)} = ?`;
        if (s === 'S')
          return `${heat} × ${n(e.waterRise)} ÷ (${n(e.sampleMass)} × ${n(e.sampleFall)}) = ?`;
        const M = n(e.sampleMass);
        const F = n(e.sampleFall);
        const { dm, dThetaCal, dThetaSteam } = U;
        const terms =
          g.calc.errorFormula === 'sheet'
            ? [
                `${dm} ÷ ${n(x.m2)}`,
                `${2 * dm} ÷ ${n(x.m1)}`,
                `${dm} ÷ ${M}`,
                `${dm} ÷ ${M}`,
                `${dThetaCal} ÷ ${n(x.thetaM)}`,
                `${dThetaCal} ÷ ${n(x.thetaR)}`,
                `${dThetaCal} ÷ ${F}`,
              ]
            : [
                `(${Sw} × ${2 * dm} + ${Sc} × ${dm}) ÷ ${heat}`,
                `${2 * dThetaCal} ÷ ${n(e.waterRise)}`,
                `${2 * dm} ÷ ${M}`,
                `${dThetaCal + dThetaSteam} ÷ ${F}`,
              ];
        return `${n(e.S)} × (${terms.join(' + ')}) = ?`;
      },
    },
  },
});
