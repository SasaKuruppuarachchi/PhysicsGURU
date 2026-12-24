import type { StageModule } from '../../../engine/stages';
import { reviewSteps } from '../../../engine/review';
import { addMistake, doneReadings, hOf, useGame } from '../game';
import { useExpT, type Exp25Key } from '../i18n';
import { HelpedSteps } from '../../../ui/HelpedSteps';
import { relationOf } from '../../../engine/relation';
import {
  checkTable,
  columns,
  handColumn,
  handTrials,
  tableExpected,
  type TableStep,
} from '../analysis';
import { help, tableSteps } from '../help';
import { columnPoint } from '../../../sim/gasCalc';

export function setTableEntry(step: string, v: number): void {
  const t = useGame.getState().table;
  useGame.setState({ table: { ...t, entered: { ...t.entered, [step]: v } }, feedback: null });
}

export function checkTableNow(): void {
  const g = useGame.getState();
  const ok = checkTable(g.table.entered);
  const asked = tableSteps(g);
  const all = asked.every((s) => ok[s]);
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
  return tableSteps().map((id) => ({ id, label: et(`table.${id}`), unit: 'mm' }));
}

function Panel() {
  const et = useExpT();
  return (
    <HelpedSteps
      help={help}
      part="table"
      steps={specs(et)}
      relation={(id) => relationOf(et(`table.wrong.${id}` as Exp25Key))}
      lockRight
      onEnter={setTableEntry}
      onCheck={checkTableNow}
    />
  );
}

const f1 = (v: number) => v.toFixed(1);
const f0 = (v: number) => v.toFixed(0);

export function Notebook() {
  const et = useExpT();
  const g = useGame();
  const cols = columns(g);
  const hand = handTrials(g);
  const handCol = handColumn(g);
  const filled = tableFilled(g);
  const done = doneReadings(g);
  const atm = g.readings.atmosphere?.value;
  const P = g.readings.pointer?.value;
  return (
    <div className="notebook" data-testid="notebook">
      <h3>{et('table.title')}</h3>
      <p className="formula">
        {et('table.atm')} h = {atm !== undefined ? f1(atm) : '?'} mm · P ={' '}
        {P !== undefined ? f0(P) : '?'} mm
      </p>
      <div className="nb-scroll">
        <table className="nb-table">
          <thead>
            <tr>
              <th scope="col">θ (°C)</th>
              <th scope="col">M ↑ (mm)</th>
              <th scope="col">h ↑ (mm)</th>
              <th scope="col">M′ ↓ (mm)</th>
              <th scope="col">h′ ↓ (mm)</th>
              <th scope="col">hθ (mm)</th>
            </tr>
          </thead>
          <tbody>
            {cols.map((c, i) => {
              const up = done.filter((t) => t.dir === 'up')[i];
              const down = up
                ? (done.find((t) => t.dir === 'down' && t.target === up.target) ?? null)
                : null;
              const isHand = !!hand && up === hand.up;
              const mine = isHand;
              const show = isHand || filled;
              const p = columnPoint(c);
              const e = g.table.entered;
              const cell = (step: TableStep, v: number | null | undefined, digits = 0) =>
                mine
                  ? (e[step]?.toString() ?? '?')
                  : show && v !== null && v !== undefined
                    ? v.toFixed(digits)
                    : v === null
                      ? '—'
                      : '…';
              return (
                <tr key={i} className={!isHand && filled ? 'pop-in' : undefined}>
                  <td>{f1(p.x)}</td>
                  <td>{up?.m ? f0(up.m.value) : '—'}</td>
                  <td>{cell('h', up ? hOf(up, g) : undefined)}</td>
                  <td>{down?.m ? f0(down.m.value) : '—'}</td>
                  <td>{down ? cell('hDash', hOf(down, g)) : '—'}</td>
                  <td>{cell('hTheta', p.y, 1)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="muted small" data-testid="table-theta-note">
        {et('table.thetaNote')}
      </p>
      <p className="muted small">
        {filled
          ? et('table.filled')
          : et('table.firstRow', { t: handCol ? f1(columnPoint(handCol).x) : '' })}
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
    setTableEntry('h', exp.h);
    if (exp.hDash !== null) setTableEntry('hDash', exp.hDash);
    setTableEntry('hTheta', Number(exp.hTheta.toFixed(1)));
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
      round: (_, v) => Number(v.toFixed(1)),
      why: (id) => et(`table.wrong.${id}`),
    });
  },
  Panel,
  Overlay: Notebook,
};
