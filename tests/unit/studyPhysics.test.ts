/** The numbers the detailed theory animations say (D78), worked out again from the physics. */
import { describe, expect, it } from 'vitest';
import { STUDIES } from '../../src/engine/studies';
import { eqText } from '../../src/ui/Eq';
import { RUNS } from '../../src/experiments/exp27/theory/story';
import { svp } from '../../src/sim/vapour';

const vars = async (id: string) => {
  const v = (await STUDIES[id]!.load()).default.vars!;
  return (k: string) => {
    const s = String(v[k]).replace('−', '-');
    // "3.34 × 10⁵"
    const m = /^([\d.-]+) × 10(⁻?)([⁰¹²³⁴⁵⁶⁷⁸⁹])$/.exec(s);
    if (!m) return Number(s);
    return Number(m[1]) * 10 ** ((m[2] ? -1 : 1) * '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(m[3]!));
  };
};

describe('numbers in the detailed theory', () => {
  it('26: the balance gives the S it started from', async () => {
    const v = await vars('exp26');
    expect(v('S')).toBe(v('Sm'));
    expect(v('Cm') * v('dHot')).toBeCloseTo((v('Cw') + 0.065 * 385) * v('dCold'), -2);
  });

  it('27: heat capacity × rate of fall is the same for both at the same temperature', async () => {
    const at = (k: 'water' | 'liquid') => RUNS[k].power[RUNS[k].temp.findIndex((x) => x <= 60)]!;
    expect(at('liquid') / at('water')).toBeCloseTo(1, 1);
    const v = await vars('exp27');
    expect(v('rl')).toBeGreaterThan(v('rw'));
    expect(v('tl')).toBeLessThan(v('tw'));
  });

  it('28 and 29: heat for the change of state + heat for the temperature = all the heat', async () => {
    const ice = await vars('exp28');
    expect(ice('Qm') + ice('Qw')).toBeCloseTo(ice('Q'), -1);
    expect(ice('Qm') / (ice('ice') / 1000)).toBeCloseTo(ice('L'), -3);
    expect(ice('rise')).toBeCloseTo(ice('L') / 4200, 0);
    const steam = await vars('exp29');
    expect(steam('L') / (4200 * 100)).toBeGreaterThan(steam('times'));
  });

  it('30: R_H from the two pressures', async () => {
    const v = await vars('exp30');
    expect((v('Pd') / v('Ps')) * 100).toBeCloseTo(v('RH'), 0);
    expect(v('Pd')).toBeCloseTo(svp(v('T')), 2);
  });

  it('31: k A Δθ/d is the heat the water takes', async () => {
    const v = await vars('exp31');
    expect((v('k') * v('A') * 1e-4 * 10) / 0.1).toBeCloseTo(v('W'), 0);
    expect(0.002 * 4200 * v('rise')).toBeCloseTo(v('W'), 0);
  });

  it('21: n from A and d_m; 22: 1/v − 1/u = 1/f', async () => {
    const p = await vars('exp21ii');
    const s = (deg: number) => Math.sin((deg * Math.PI) / 180);
    expect(s((p('A') + p('dm')) / 2) / s(p('A') / 2)).toBeCloseTo(p('n'), 2);
    for (const id of ['exp22i', 'exp22ii']) {
      const v = await vars(id);
      expect(1 / v('v') - 1 / v('u'), id).toBeCloseTo(1 / v('f'), 4);
    }
    const m = await vars('exp22ii');
    expect(m('y') - m('x')).toBeCloseTo(m('v'), 6);
  });

  it('25: γ_V is one part in 273 for every degree', async () => {
    const v = await vars('exp25');
    expect(1 / v('gamma')).toBeCloseTo(273, 0);
    expect(v('zero')).toBe(273);
  });

  it('32: E = I r + I R₁ + V at both currents', async () => {
    const v = await vars('exp32');
    for (const k of ['1', '2']) {
      const I = v(`I${k}`) / 1000;
      expect(I * (v('r') + v('R1')) + v(`V${k}`) / 1000).toBeCloseTo(v('E'), 3);
    }
  });

  it('33, 34, 35, 37: the balance lengths give the values said', async () => {
    const b = await vars('exp33');
    expect((b('Rp') * b('rest')) / b('l')).toBeCloseTo(b('R'), 1);
    const c = await vars('exp34');
    expect(c('R0') * (1 + c('alpha') * c('hot'))).toBeCloseTo(c('Rhot'), 0);
    expect((100 * c('lh')) / (100 - c('lh'))).toBeCloseTo(c('Rhot'), 0);
    const p = await vars('exp35');
    expect(p('E1') / p('E2')).toBeCloseTo(p('ratio'), 1);
    expect(p('l1') / p('l2')).toBeCloseTo(p('ratio'), 1);
    const r = await vars('exp37');
    expect(r('R') * (r('l0') / r('l') - 1)).toBeCloseTo(r('r'), 1);
    expect(r('V') + r('lost')).toBeCloseTo(r('E'), 2);
  });
});

describe('the relation markup', () => {
  it('reads as plain text, fractions in fractions too', () => {
    expect(eqText('Q = m [S] (θ_s − θ_m)')).toBe('Q = m S (θs − θm)');
    expect(eqText('n = {sin({A + d_m|2})|sin({A|2})}')).toBe(
      'n = (sin((A + dm)/(2)))/(sin((A)/(2)))',
    );
    expect(eqText('⟦m s_c⟧ ({dθ|dt})_w')).toBe('[m sc] ((dθ)/(dt))w');
  });
});
