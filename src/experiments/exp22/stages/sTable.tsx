import { roundedTooFar } from '../../../engine/rounding';
import type { StageModule } from '../../../engine/stages';
import { reviewSteps } from '../../../engine/review';
import { addMistake, useGame } from '../game';
import { useExpT } from '../i18n';
import { CalcSteps } from '../../../ui/CalcSteps';
import {
  checkTable,
  columns,
  handColumn,
  pointOf,
  signSlip,
  tableExpected,
  vSigned,
} from '../analysis';
import { TABLE_STEPS } from '../content';

/** Practice mode may move on after this many checks even if the row is still wrong. */
const GIVE_AFTER = 2;

export function setTableEntry(step: string, v: number): void {
  const t = useGame.getState().table;
  useGame.setState({ table: { ...t, entered: { ...t.entered, [step]: v } }, feedback: null });
}

export function checkTableNow(): void {
  const g = useGame.getState();
  const ok = checkTable(g.table.entered);
  const all = ok.invU && ok.invV;
  const first = g.table.checks === 0;
  if (first && !all) addMistake('table_error');
  const exp = tableExpected(g);
  const wrong = ok.invU ? 'invV' : 'invU';
  const v = g.table.entered[wrong];
  const want = exp?.[wrong];
  const rounded = roundedTooFar(v, want);
  useGame.setState({
    table: { ...g.table, checks: g.table.checks + 1, firstOk: first ? all : g.table.firstOk },
    feedback: all
      ? { key: g.table.firstOk === false ? 'table.rightLate' : 'table.right', tone: 'ok' }
      : !ok.invV && ok.invU && signSlip(g.table.entered, g)
        ? { key: 'table.sign', tone: 'warn' }
        : rounded
          ? { key: 'table.moreFigures', tone: 'warn', vars: { v: v! } }
          : { key: ok.invU ? 'table.wrongV' : 'table.wrongU', tone: 'warn' },
  });
}

/** The table is filled (and Next opens) once the row is right, or after GIVE_AFTER tries. */
export function tableFilled(g = useGame.getState()): boolean {
  const ok = checkTable(g.table.entered, g);
  return (
    (ok.invU && ok.invV) ||
    g.table.checks >= GIVE_AFTER ||
    (g.mode === 'exam' && g.table.checks > 0)
  );
}

function specs(et: ReturnType<typeof useExpT>) {
  return TABLE_STEPS.map((id) => ({
    id,
    label: et(`table.${id}`),
    unit: '10⁻² cm⁻¹',
    signed: id === 'invV',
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
const signed = (v: number) => (v < 0 ? '−' : '+') + Math.abs(v).toFixed(1);

/** The table: a row per image (u, v with the sheets' signs, 1/u, 1/v); turned for a phone. */
export function Notebook() {
  const et = useExpT();
  const g = useGame();
  const cols = columns(g);
  const hand = handColumn(g);
  const filled = tableFilled(g);
  const fmt = (v: number | undefined) => (v === undefined ? '?' : String(v).replace('-', '−'));
  return (
    <div className="notebook" data-testid="notebook">
      <h3>{et('table.title')}</h3>
      <div className="nb-scroll">
        <table className="nb-table">
          <thead>
            <tr>
              <th scope="col">u (cm)</th>
              <th scope="col">v (cm)</th>
              <th scope="col">1/u (10⁻² cm⁻¹)</th>
              <th scope="col">1/v (10⁻² cm⁻¹)</th>
            </tr>
          </thead>
          <tbody>
            {cols.map((c, i) => {
              const mine = c === hand && !filled;
              const show = c === hand || filled;
              const p = pointOf(c);
              return (
                <tr key={i} className={c !== hand && filled ? 'pop-in' : undefined}>
                  <td>+{f1(c.u!.value)}</td>
                  <td className="nowrap">
                    {signed(vSigned(c))}
                    {c.kind === 'virtual' ? '\u00a0*' : ''}
                  </td>
                  <td>{mine ? fmt(g.table.entered.invU) : show ? p.x.toFixed(3) : '…'}</td>
                  <td>
                    {mine
                      ? fmt(g.table.entered.invV)
                      : show
                        ? (p.y < 0 ? '−' : '+') + Math.abs(p.y).toFixed(3)
                        : '…'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="muted small">{et('table.virtualNote')}</p>
      <p className="muted small">
        {filled ? et('table.filled') : et('table.firstRow', { u: hand ? hand.u!.value : '' })}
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
    setTableEntry('invU', Number(exp.invU.toPrecision(4)));
    setTableEntry('invV', Number(exp.invV.toPrecision(4)));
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
      why: (id) =>
        et(
          id === 'invU'
            ? 'table.wrongU'
            : signSlip(g.table.entered, g)
              ? 'table.sign'
              : 'table.wrongV',
        ),
    });
  },
  Panel,
  Overlay: Notebook,
};
