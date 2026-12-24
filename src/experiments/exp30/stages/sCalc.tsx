import { Fragment, useState, type MouseEvent } from 'react';
import type { StageModule } from '../../../engine/stages';
import { reviewSteps } from '../../../engine/review';
import { addMistake, useGame } from '../game';
import { useExpT, type Exp30Key } from '../i18n';
import { CALC_STEPS, FORMULA, stepKind, type CalcStep } from '../content';
import { checkCalc, expectedSteps } from '../analysis';
import { CalcSteps } from '../../../ui/CalcSteps';
import { TABLE_DECIMALS, TABLE_RANGE, svpTable, toTableTemp } from '../../../sim/vapour';
import { CONFIG } from '../content';

/** the sheet pairs θ + Δθ with T + ΔT; the extreme pairing takes θ − Δθ instead */
const SIGNS: Partial<Record<CalcStep, { s: string }>> = {
  PsHi: { s: CONFIG.pairing === 'sheet' ? '+' : '−' },
  PsLo: { s: CONFIG.pairing === 'sheet' ? '−' : '+' },
};

const UNIT = { temp: '°C', pressure: 'kPa', rh: '%' } as const;
/** the first part of the sheet: the dew point, the room temperature and R_H itself */
const MAIN: readonly CalcStep[] = ['T', 'theta', 'Pd', 'Ps', 'RH'];

function expected() {
  return expectedSteps(useGame.getState().readings);
}

export function setEntry(step: string, v: number): void {
  const g = useGame.getState();
  useGame.setState({ calc: { ...g.calc, entered: { ...g.calc.entered, [step]: v } } });
}

/** Check all steps; the first check is what counts for the score. */
export function checkNow(): void {
  const g = useGame.getState();
  const exp = expected();
  if (!exp) return;
  const res = checkCalc(g.calc.entered, exp);
  const first = g.calc.checks === 0;
  if (first) {
    if (MAIN.some((s) => !res.ok[s])) addMistake('calc_error');
    if (CALC_STEPS.some((s) => !MAIN.includes(s) && !res.ok[s])) addMistake('error_calc_error');
  }
  const wrong = CALC_STEPS[res.firstWrong];
  const r = exp.result;
  useGame.setState({
    calc: {
      ...g.calc,
      checks: g.calc.checks + 1,
      firstWrong: first ? res.firstWrong : g.calc.firstWrong,
      firstCorrect: first ? res.correct : g.calc.firstCorrect,
      T: Math.round(r.T * 100) / 100,
      RH: Math.round(r.RH * 100) / 100,
      dRH: Math.round(r.dRH * 100) / 100,
    },
    feedback:
      res.firstWrong < 0
        ? { key: 'calc.allRight', tone: 'ok' }
        : {
            key: `calc.wrong.${stepKind(wrong!)}`,
            tone: 'warn',
            vars: {
              n: res.firstWrong + 1,
              t:
                exp.lookupAt[wrong!] !== undefined
                  ? toTableTemp(exp.lookupAt[wrong!]!).toFixed(1)
                  : '',
            },
          },
  });
}

function specs(et: ReturnType<typeof useExpT>) {
  return CALC_STEPS.map((id) => ({
    id,
    label: et(`calc.${id}` as Exp30Key, SIGNS[id]),
    unit: UNIT[stepKind(id)],
  }));
}

function Panel() {
  const et = useExpT();
  const calc = useGame((s) => s.calc);
  const mode = useGame((s) => s.mode);
  const exp = calc.checks > 0 ? expected() : null;
  const res = exp ? checkCalc(calc.entered, exp) : null;
  return (
    <CalcSteps
      steps={specs(et)}
      entered={calc.entered}
      marks={res && mode === 'practice' ? res.ok : null}
      locked={mode === 'exam' && calc.checks > 0}
      onEnter={(id, v) => {
        setEntry(id, v);
        useGame.setState({ feedback: null });
      }}
      onCheck={checkNow}
    />
  );
}

const TENTHS = Array.from({ length: 10 }, (_, i) => i);
const ROWS = Array.from(
  { length: TABLE_RANGE.to - TABLE_RANGE.from + 1 },
  (_, i) => TABLE_RANGE.from + i,
);

/** Saturated vapour pressure, kPa: one row per degree, one column per tenth (read only). */
export function VapourTable() {
  const et = useExpT();
  // the picked value: whole degrees and tenths (a reading aid only, nothing is recorded)
  const [pick, setPick] = useState<{ t: number; d: number } | null>(null);
  const onTap = (e: MouseEvent<HTMLTableElement>) => {
    const cell = (e.target as HTMLElement).closest('td');
    const t = Number(cell?.dataset.t);
    const d = Number(cell?.dataset.d);
    if (!cell || !Number.isFinite(t) || !Number.isFinite(d)) return;
    setPick(pick && pick.t === t && pick.d === d ? null : { t, d });
  };
  const line = (on: boolean) => (on ? 'svp-line' : undefined);
  return (
    <>
      <p className="svp-pick" aria-live="polite" data-testid="svp-pick">
        {pick
          ? `${(pick.t + pick.d / 10).toFixed(1)} °C → ${svpTable(pick.t + pick.d / 10).toFixed(TABLE_DECIMALS)} kPa`
          : et('calc.tableTap')}
      </p>
      <div className="svp-wrap" tabIndex={0} aria-label={et('calc.tableTitle')}>
        <table className="nb-table svp-table" data-testid="svp-table" onClick={onTap}>
          <caption>{et('calc.tableCaption')}</caption>
          <thead>
            <tr>
              <th scope="col">°C</th>
              {TENTHS.map((d) => (
                <th scope="col" key={d} className={line(pick?.d === d)}>
                  .{d}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((t) => (
              <tr key={t}>
                <th scope="row" className={line(pick?.t === t)}>
                  {t}
                </th>
                {(t === TABLE_RANGE.to ? [0] : TENTHS).map((d) => {
                  const here = pick?.t === t && pick.d === d;
                  return (
                    <td
                      key={d}
                      data-t={t}
                      data-d={d}
                      className={here ? 'svp-cell' : line(pick?.t === t || pick?.d === d)}
                    >
                      {svpTable(t + d / 10).toFixed(TABLE_DECIMALS)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Notebook() {
  const et = useExpT();
  const r = useGame((s) => s.readings);
  const f = (v: number | undefined) => (v === undefined ? '—' : v.toFixed(1));
  return (
    <div className="notebook" data-testid="notebook">
      <h3>{et('calc.readingsTitle')}</h3>
      <dl className="nb-grid">
        <div className="nb-row">
          <dt>θ₁</dt>
          <dd>{f(r.theta1?.value)} °C</dd>
        </div>
        <div className="nb-row">
          <dt>θ₂</dt>
          <dd>{f(r.theta2?.value)} °C</dd>
        </div>
      </dl>
      <table className="nb-table">
        <thead>
          <tr>
            <th scope="col">{et('calc.trial')}</th>
            <th scope="col">T₂ (°C)</th>
            <th scope="col">T₁ (°C)</th>
          </tr>
        </thead>
        <tbody>
          {r.trials.map((t, i) => (
            <tr key={i}>
              <td>{i + 1}</td>
              <td>{f(t.T2?.value)}</td>
              <td>{f(t.T1?.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {r.trials.length > 1 && <p className="muted small">{et('calc.meanNote')}</p>}
      <h3>{et('calc.formulaTitle')}</h3>
      <p className="formula">{FORMULA.dew}</p>
      <p className="formula">{FORMULA.rh}</p>
      <h3>{et('calc.errorTitle')}</h3>
      {FORMULA.error.map((l) => (
        <Fragment key={l}>
          <p className="formula small">{l}</p>
        </Fragment>
      ))}
      <h3>{et('calc.tableTitle')}</h3>
      <VapourTable />
    </div>
  );
}

const ROUND = (s: CalcStep) => (stepKind(s) === 'pressure' ? 1000 : 100);

export const calcStage: StageModule = {
  id: 'calc',
  camera: 'overview',
  titleKey: 'stage.calc.title',
  instrKey: 'stage.calc.instr',
  hintKey: 'stage.calc.hint',
  useWaitingFor: () => {
    const et = useExpT();
    const checked = useGame((s) => s.calc.checks > 0);
    return checked ? null : { key: 'wait.calc', vars: { check: et('calc.check') } };
  },
  autoFill: () => {
    const exp = expected();
    if (!exp) return;
    for (const s of CALC_STEPS) setEntry(s, Math.round(exp.steps[s] * ROUND(s)) / ROUND(s));
    checkNow();
  },
  review: (et) => {
    const g = useGame.getState();
    const exp = expected();
    if (!exp) return [];
    return reviewSteps(specs(et), {
      entered: g.calc.entered,
      ok: checkCalc(g.calc.entered, exp).ok,
      right: exp.steps,
      round: (id, v) => Math.round(v * ROUND(id as CalcStep)) / ROUND(id as CalcStep),
      why: (id, n) => {
        const at = exp.lookupAt[id as CalcStep];
        return et(`calc.wrong.${stepKind(id as CalcStep)}`, {
          n,
          t: at === undefined ? '' : toTableTemp(at).toFixed(1),
        });
      },
    });
  },
  Panel,
  Overlay: Notebook,
};
