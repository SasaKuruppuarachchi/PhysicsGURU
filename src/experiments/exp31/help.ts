/** The hints of sheet 31 (D88). */
import { createHelp } from '../../engine/stepHelp';
import { meanOf, num, spreadOf } from '../../engine/helpNumbers';
import { S_WATER } from '../../sim/materials';
import { plannedTrials, useGame } from './game';
import { calcSteps, CONFIG } from './content';
import { expectedSteps, trialInputs } from './analysis';

const steps = () => calcSteps(plannedTrials());

export function expected() {
  return expectedSteps(useGame.getState().readings, plannedTrials(), CONFIG.errorMethod);
}

export const isKi = (step: string) => /^k\d$/.test(step);
const DECIMALS: Record<string, number> = { D: 2, area: 1, flow: 3, dk: 1 };
export const round = (step: string, v: number): number => Number(v.toFixed(DECIMALS[step] ?? 0));

export const help = createHelp({
  session: useGame,
  parts: {
    calc: {
      steps,
      want: (s) => expected()?.steps[s],
      round,
      needs: (s) => {
        if (s === 'area') return ['D'];
        if (s === 'k1') return ['D', 'area', 'flow'];
        if (isKi(s)) return ['D', 'area'];
        if (s === 'meanK') return steps().filter(isKi);
        return s === 'dk' ? steps().filter((x) => isKi(x) || x === 'meanK') : [];
      },
      nudge: (s) =>
        isKi(s)
          ? 'hint.ki.1'
          : s === 'D' || s === 'meanK'
            ? 'hint.mean.1'
            : s === 'dk'
              ? steps().includes('meanK')
                ? 'hint.spread.1'
                : 'hint.relErr.1'
              : `hint.${s}.1`,
      numbers: (s) => {
        const g = useGame.getState();
        const r = g.readings;
        const e = g.calc.entered;
        const x = trialInputs(r, isKi(s) ? Number(s.slice(1)) - 1 : 0);
        if (!x) return '?';
        const n = (v: number | null | undefined) => num(v, 5);
        const all = steps()
          .filter(isKi)
          .map((k) => e[k]);
        const water = `(${n(x.m2)} − ${n(x.m1)})`;
        const hot = `(${n(x.theta1)} − ${n(x.theta2)})`;
        const warm = `(${n(x.theta3)} − ${n(x.theta4)})`;
        if (s === 'D') return meanOf(r.D.map((d) => d?.value));
        if (s === 'area') return `3.142 × ${n(e.D)} × ${n(e.D)} ÷ 4 = ?`;
        if (s === 'flow') return `${water} ÷ ${n(x.t)} = ?`;
        // masses in kg, lengths in m
        if (isKi(s))
          return `${water} ÷ 1000 ÷ ${n(x.t)} × ${S_WATER} × ${warm} × (${n(r.d?.value)} ÷ 1000) ÷ ((${n(e.area)} ÷ 1000000) × ${hot}) = ?`;
        if (s === 'meanK') return meanOf(all);
        if (steps().includes('meanK')) return spreadOf(e.meanK, all);
        const dd = r.d?.by === 'vernier' ? 0.05 : 1;
        return `${n(e.k1)} × (0.02 ÷ ${water} + 0.25 ÷ ${n(x.t)} + 1 ÷ ${warm} + 1 ÷ ${hot} + ${dd} ÷ ${n(r.d?.value)} + 0.1 ÷ ${n(e.D)}) = ?`;
      },
    },
  },
});
