/** The hints of sheets 21(i) and 21(ii) (D87, D88). Angles are in arc-minutes. */
import { createHelp } from '../../engine/stepHelp';
import { angleText } from '../../ui/angle';
import { useGame } from './game';
import { CONFIG, COUNT_STEPS, type CountStep } from './content';
import { expectedCalc, steps } from './analysis';

const deg = (min: number | undefined) => (min === undefined ? '?' : `${angleText(min)}′`);

/** the angles are typed to the minute, n to four decimals */
export const round = (step: string, v: number): number =>
  step === 'n' ? Number(v.toFixed(4)) : Math.round(v);

export const help = createHelp({
  session: useGame,
  parts: {
    count: {
      steps: () => COUNT_STEPS,
      want: (s) => CONFIG.count[s as CountStep],
      round: (_, v) => v,
      exact: true,
      numbers: (step) => {
        const { entered, help: map } = useGame.getState().count;
        // a hint for one step does not give another one away
        const found = (id: string) => (map?.[id]?.ok ? entered[id] : '…');
        if (step === 'mainDiv') return '1° ÷ 2 = ?';
        if (step === 'divs') return '10 + 10 + 10 = ?';
        if (step === 'span') return `${found('divs')} − 1 = ?`;
        return `30′ − (${found('span')} × 30′) ÷ ${found('divs')} = ?`;
      },
    },
    calc: {
      steps,
      want: (s) => expectedCalc()?.[s],
      round,
      exact: true,
      show: (v, s) => (s === 'n' ? v : deg(v)),
      numbers: (step) => {
        const g = useGame.getState();
        const { Q, P } = g.readings;
        const e = g.calc.entered;
        const turn = (q?: number, p?: number) =>
          q === undefined || p === undefined
            ? '?'
            : `${deg(q)}${q < p ? ' + 360°' : ''} − ${deg(p)} = ?`;
        switch (step) {
          case 't1':
          case 'd1':
            return turn(Q.v1?.value, P.v1?.value);
          case 't2':
          case 'd2':
            return turn(Q.v2?.value, P.v2?.value);
          case 'twoA':
            return `(${deg(e.t1)} + ${deg(e.t2)}) ÷ 2 = ?`;
          case 'A':
            return `${deg(e.twoA)} ÷ 2 = ?`;
          case 'dm':
            return `(${deg(e.d1)} + ${deg(e.d2)}) ÷ 2 = ?`;
          default: {
            const A = deg(g.procedure.givenA ?? undefined);
            return `sin((${A} + ${deg(e.dm)}) ÷ 2) ÷ sin(${A} ÷ 2) = ?`;
          }
        }
      },
    },
  },
});
