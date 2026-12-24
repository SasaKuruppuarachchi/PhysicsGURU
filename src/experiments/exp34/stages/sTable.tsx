import type { StageModule } from '../../../engine/stages';
import { reviewSteps } from '../../../engine/review';
import { addMistake, useGame } from '../game';
import { useExpT } from '../i18n';
import { HelpedSteps } from '../../../ui/HelpedSteps';
import { relationOf } from '../../../engine/relation';
import { checkTable, columns, handColumn, tableExpected } from '../analysis';
import { help, TABLE_STEPS } from '../help';
import { columnPoint } from '../../../sim/alphaCalc';

export function setTableEntry(step: string, v: number): void {
  const t = useGame.getState().table;
  useGame.setState({ table: { ...t, entered: { ...t.entered, [step]: v } }, feedback: null });
}

export function checkTableNow(): void {
  const g = useGame.getState();
  const ok = checkTable(g.table.entered);
  const all = ok.meanL && ok.Rtheta;
  const first = g.table.checks === 0;
  if (first && !all) addMistake('calc_error');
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
    unit: id === 'meanL' ? 'cm' : 'Ω',
  }));
}

function Panel() {
  const et = useExpT();
  return (
    <HelpedSteps
      help={help}
      part="table"
      steps={specs(et)}
      relation={(id) => relationOf(et(id === 'meanL' ? 'table.wrongMean' : 'table.wrongR'))}
      lockRight
      onEnter={setTableEntry}
      onCheck={checkTableNow}
    />
  );
}

const f1 = (v: number) => v.toFixed(1);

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
            <th scope="col">θ (°C)</th>
            <th scope="col">l ↑ (cm)</th>
            <th scope="col">l′ ↓ (cm)</th>
            <th scope="col">R (Ω)</th>
            <th scope="col">{et('table.meanHead')} (cm)</th>
            <th scope="col">Rθ (Ω)</th>
          </tr>
        </thead>
        <tbody>
          {cols.map((c, i) => {
            const mine = c === hand;
            const show = c === hand || filled;
            const p = columnPoint(c);
            return (
              <tr key={i} className={c !== hand && filled ? 'pop-in' : undefined}>
                <td>{f1(p.theta)}</td>
                <td>{f1(c.up.l)}</td>
                <td>{c.down ? f1(c.down.l) : '—'}</td>
                <td>{c.down && c.down.R !== c.up.R ? `${c.up.R}/${c.down.R}` : c.up.R}</td>
                <td>
                  {mine ? (g.table.entered.meanL?.toString() ?? '?') : show ? p.l.toFixed(2) : '…'}
                </td>
                <td>
                  {mine
                    ? (g.table.entered.Rtheta?.toString() ?? '?')
                    : show
                      ? p.Rtheta.toFixed(2)
                      : '…'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="muted small">
        {filled
          ? et('table.filled')
          : et('table.firstRow', { t: hand ? f1(columnPoint(hand).theta) : '' })}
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
    setTableEntry('meanL', Number(exp.meanL.toFixed(2)));
    setTableEntry('Rtheta', Number(exp.Rtheta.toPrecision(5)));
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
      round: (_, v) => Number(v.toFixed(2)),
      why: (id) => et(id === 'meanL' ? 'table.wrongMean' : 'table.wrongR'),
    });
  },
  Panel,
  Overlay: Notebook,
};
