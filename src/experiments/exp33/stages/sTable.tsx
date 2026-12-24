import type { StageModule } from '../../../engine/stages';
import { reviewSteps } from '../../../engine/review';
import { addMistake, useGame } from '../game';
import { useExpT } from '../i18n';
import { HelpedSteps } from '../../../ui/HelpedSteps';
import { relationOf } from '../../../engine/relation';
import { checkTable, tableExpected } from '../analysis';
import { help, round, TABLE_STEPS } from '../help';

export function setTableEntry(step: string, v: number): void {
  const t = useGame.getState().table;
  useGame.setState({ table: { ...t, entered: { ...t.entered, [step]: v } }, feedback: null });
}

export function checkTableNow(): void {
  const g = useGame.getState();
  const ok = checkTable(g.table.entered);
  const all = ok.invRp && ok.invL;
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
    unit: id === 'invRp' ? 'Ω⁻¹' : 'cm⁻¹',
  }));
}

function Panel() {
  const et = useExpT();
  return (
    <HelpedSteps
      help={help}
      part="table"
      steps={specs(et)}
      relation={(id) => relationOf(et(id === 'invL' ? 'table.wrongL' : 'table.wrongRp'))}
      lockRight
      onEnter={setTableEntry}
      onCheck={checkTableNow}
    />
  );
}

const f = (v: number) => v.toPrecision(3);

export function Notebook() {
  const et = useExpT();
  const g = useGame();
  const trials = g.readings.trials.filter((t) => t.l);
  const filled = tableFilled(g);
  return (
    <div className="notebook" data-testid="notebook">
      <h3>{et('table.title')}</h3>
      <table className="nb-table">
        <thead>
          <tr>
            <th scope="col">R′ (Ω)</th>
            <th scope="col">l (cm)</th>
            <th scope="col">1/R′ (Ω⁻¹)</th>
            <th scope="col">1/l (cm⁻¹)</th>
          </tr>
        </thead>
        <tbody>
          {trials.map((t, i) => {
            const show = i > 0 ? filled : true;
            const mine = i === 0;
            return (
              <tr key={i} className={i > 0 && filled ? 'pop-in' : undefined}>
                <td>{t.Rp.toFixed(1)}</td>
                <td>{t.l!.value.toFixed(1)}</td>
                <td>
                  {mine ? (g.table.entered.invRp?.toString() ?? '?') : show ? f(1 / t.Rp) : '…'}
                </td>
                <td>
                  {mine
                    ? (g.table.entered.invL?.toString() ?? '?')
                    : show
                      ? f(1 / t.l!.value)
                      : '…'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="muted small">{filled ? et('table.filled') : et('table.firstRow')}</p>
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
    setTableEntry('invRp', round('invRp', exp.invRp));
    setTableEntry('invL', round('invL', exp.invL));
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
      why: (id) => et(id === 'invL' ? 'table.wrongL' : 'table.wrongRp'),
    });
  },
  Panel,
  Overlay: Notebook,
};
