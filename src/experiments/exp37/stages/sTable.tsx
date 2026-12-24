import { roundedTooFar } from '../../../engine/rounding';
import type { StageModule } from '../../../engine/stages';
import { reviewSteps } from '../../../engine/review';
import { addMistake, useGame } from '../game';
import { useExpT } from '../i18n';
import { CalcSteps } from '../../../ui/CalcSteps';
import { checkTable, columns, handColumn, tableExpected } from '../analysis';
import { TABLE_STEPS } from '../content';
import { pointOf } from '../analysis';

/** Practice mode may move on after this many checks even if the row is still wrong. */
const GIVE_AFTER = 2;

export function setTableEntry(step: string, v: number): void {
  const t = useGame.getState().table;
  useGame.setState({ table: { ...t, entered: { ...t.entered, [step]: v } }, feedback: null });
}

export function checkTableNow(): void {
  const g = useGame.getState();
  const ok = checkTable(g.table.entered);
  const all = ok.invR && ok.invL;
  const first = g.table.checks === 0;
  if (first && !all) addMistake('table_error');
  const exp = tableExpected(g);
  const wrong = ok.invR ? 'invL' : 'invR';
  const v = g.table.entered[wrong];
  const want = exp?.[wrong];
  const rounded = roundedTooFar(v, want);
  useGame.setState({
    table: { ...g.table, checks: g.table.checks + 1, firstOk: first ? all : g.table.firstOk },
    feedback: all
      ? { key: g.table.firstOk === false ? 'table.rightLate' : 'table.right', tone: 'ok' }
      : rounded
        ? { key: 'table.moreFigures', tone: 'warn', vars: { v: v! } }
        : { key: ok.invR ? 'table.wrongL' : 'table.wrongR', tone: 'warn' },
  });
}

/** The table is filled (and Next opens) once the row is right, or after GIVE_AFTER tries. */
export function tableFilled(g = useGame.getState()): boolean {
  const ok = checkTable(g.table.entered, g);
  return (
    (ok.invR && ok.invL) ||
    g.table.checks >= GIVE_AFTER ||
    (g.mode === 'exam' && g.table.checks > 0)
  );
}

function specs(et: ReturnType<typeof useExpT>) {
  return TABLE_STEPS.map((id) => ({
    id,
    label: et(`table.${id}`),
    unit: id === 'invR' ? 'Ω⁻¹' : '10⁻³ cm⁻¹',
  }));
}

function Panel() {
  const et = useExpT();
  const table = useGame((s) => s.table);
  const mode = useGame((s) => s.mode);
  const res = table.checks > 0 ? checkTable(table.entered) : null;
  const locked = tableFilled() && table.checks > 0;
  const exp = tableExpected();
  // locked with a value still wrong: the right values (T27)
  const missed =
    locked && res && exp && mode === 'practice' ? TABLE_STEPS.filter((s) => !res[s]) : [];
  return (
    <>
      <CalcSteps
        steps={specs(et)}
        entered={table.entered}
        marks={res && mode === 'practice' ? res : null}
        locked={locked}
        onEnter={setTableEntry}
        onCheck={checkTableNow}
      />
      {missed.length > 0 && (
        <p className="muted" data-testid="table-answers">
          {et('table.answers', {
            list: missed.map((s) => `${et(`table.${s}`)} = ${exp![s].toPrecision(4)}`).join(' · '),
          })}
        </p>
      )}
    </>
  );
}

const f1 = (v: number) => v.toFixed(1);

/** The table: a row per reading (R, l, 1/R, 1/l); the sheet's columns, turned for a phone. */
export function Notebook() {
  const et = useExpT();
  const g = useGame();
  const cols = columns(g);
  const hand = handColumn(g);
  const filled = tableFilled(g);
  return (
    <div className="notebook" data-testid="notebook">
      <h3>{et('table.title')}</h3>
      <table className="nb-table">
        <thead>
          <tr>
            <th scope="col">R (Ω)</th>
            <th scope="col">l (cm)</th>
            <th scope="col">1/R (Ω⁻¹)</th>
            <th scope="col">1/l (10⁻³ cm⁻¹)</th>
          </tr>
        </thead>
        <tbody>
          {cols.map((c, i) => {
            const mine = c === hand && !filled;
            const show = c === hand || filled;
            const p = pointOf(c);
            return (
              <tr key={i} className={c !== hand && filled ? 'pop-in' : undefined}>
                <td>{c.R}</td>
                <td>{f1(c.l!.value)}</td>
                <td>
                  {mine ? (g.table.entered.invR?.toString() ?? '?') : show ? p.x.toFixed(4) : '…'}
                </td>
                <td>
                  {mine ? (g.table.entered.invL?.toString() ?? '?') : show ? p.y.toFixed(4) : '…'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="muted small">
        {filled ? et('table.filled') : et('table.firstRow', { r: hand ? hand.R : '' })}
      </p>
    </div>
  );
}

export const tableStage: StageModule = {
  id: 'table',
  camera: 'overview',
  titleKey: 'stage.table.title',
  instrKey: 'stage.table.instr',
  hintKey: 'stage.table.hint',
  useWaitingFor: () => {
    const et = useExpT();
    const filled = useGame((s) => tableFilled(s));
    return filled ? null : { key: 'wait.table', vars: { check: et('calc.check') } };
  },
  autoFill: () => {
    const exp = tableExpected();
    if (!exp) return;
    setTableEntry('invR', Number(exp.invR.toPrecision(4)));
    setTableEntry('invL', Number(exp.invL.toPrecision(4)));
    checkTableNow();
  },
  review: (et) => {
    const g = useGame.getState();
    const right = tableExpected(g);
    if (!right) return [];
    return reviewSteps(specs(et), {
      entered: g.table.entered,
      ok: checkTable(g.table.entered, g),
      right,
      round: (_, v) => Number(v.toPrecision(4)),
      why: (id) => et(id === 'invL' ? 'table.wrongL' : 'table.wrongR'),
    });
  },
  Panel,
  Overlay: Notebook,
};
