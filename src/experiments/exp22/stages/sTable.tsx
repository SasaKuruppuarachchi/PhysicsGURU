import type { StageModule } from '../../../engine/stages';
import { reviewSteps } from '../../../engine/review';
import { addMistake, useGame } from '../game';
import { useExpT } from '../i18n';
import { HelpedSteps } from '../../../ui/HelpedSteps';
import { relationOf } from '../../../engine/relation';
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
import { help, round } from '../help';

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
  useGame.setState({
    table: {
      ...g.table,
      checks: g.table.checks + 1,
      firstOk: first ? all : g.table.firstOk,
      help: help.after('table', ok),
    },
    feedback: help.feedback(all, 'table.right'),
  });
}

/** The table is filled (and Next opens) once the row is right or unlocked; in an exam once checked. */
export function tableFilled(g = useGame.getState()): boolean {
  return help.on(g) ? help.filled('table', g) : g.table.checks > 0;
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
  return (
    <HelpedSteps
      help={help}
      part="table"
      steps={specs(et)}
      relation={(id) => relationOf(et(id === 'invU' ? 'table.wrongU' : 'table.wrongV'))}
      lockRight
      onEnter={setTableEntry}
      onCheck={checkTableNow}
    />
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
              const mine = c === hand;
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
    const checked = useGame((s) => s.table.checks > 0);
    if (filled) return null;
    return checked ? 'help.waitRight' : { key: 'wait.table', vars: { check: et('calc.check') } };
  },
  autoFill: () => {
    const exp = tableExpected();
    if (!exp) return;
    setTableEntry('invU', round('invU', exp.invU));
    setTableEntry('invV', round('invV', exp.invV));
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
      round,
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
