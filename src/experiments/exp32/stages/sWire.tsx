import type { StageModule } from '../../../engine/stages';
import { useRun } from '../run';
import { addMistake, notify, patchProcedure, useGame } from '../game';
import { useExpT, type Exp32Key } from '../i18n';
import {
  SHEET_WIRES,
  reversedMeters,
  shortsCell,
  sliderUnused,
  wiringProblem,
  type TerminalId,
} from '../wiring';
import { Schematic } from '../ui/Schematic';
import { exp32Translator } from '../i18n';
import { useSettings } from '../../../app/settings';

/** The circuit passed its last check, and nothing changed since. */
let wiringOk = false;
export function wiringPassed(): boolean {
  return wiringOk;
}

/** Tap a terminal: the first starts a wire, the second ends it (tap the first again to cancel). */
export function tapTerminal(id: TerminalId): void {
  const run = useRun.getState();
  if (useGame.getState().stage !== 'wire') return;
  if (run.wireFrom === null) {
    useRun.setState({ wireFrom: id });
    return;
  }
  if (run.wireFrom === id) {
    useRun.setState({ wireFrom: null });
    return;
  }
  const a = run.wireFrom;
  const dup = run.wires.some((w) => (w.a === a && w.b === id) || (w.a === id && w.b === a));
  useRun.setState({ wireFrom: null, wires: dup ? run.wires : [...run.wires, { a, b: id }] });
  setChanged();
}

export function removeWire(i: number): void {
  const wires = useRun.getState().wires.slice();
  wires.splice(i, 1);
  useRun.setState({ wires });
  setChanged();
}

function setChanged(): void {
  wiringOk = false;
  // the wires are the circuit the simulation solves
  useRun.getState().lab.setWires(useRun.getState().wires);
  useGame.setState({ feedback: null });
  // a short across the cell is said at once
  if (shortsCell(useRun.getState().wires))
    useGame.setState({ feedback: { key: 'wire.short', tone: 'warn' } });
}

/** Check the wires against the sheet's circuit and say the first problem in words. */
export function checkCircuit(): void {
  const wires = useRun.getState().wires;
  const g = useGame.getState();
  const checks = g.procedure.wiringChecks + 1;
  patchProcedure({ wiringChecks: checks, wires: wires.length });
  const p = wiringProblem(wires);
  const tr = exp32Translator(useSettings.getState().lang);
  if (!p) {
    const back = reversedMeters(wires);
    // practice mode asks for the + sides; exam mode leaves it to the needle (no "correct" claim)
    if (back.length > 0) {
      const practice = g.mode === 'practice';
      wiringOk = !practice;
      const m = tr(back[0] === 'volt' ? 'term.voltmeter' : 'term.ammeter');
      useGame.setState({
        feedback: practice
          ? { key: 'wire.reversed', tone: 'warn', vars: { m } }
          : { key: 'wire.connected', tone: 'ok' },
      });
      return;
    }
    if (!wiringOk) notify({ icon: '⚡', cue: 'star', lines: [{ key: 'wire.closedNotice' }] });
    wiringOk = true;
    useGame.setState({ feedback: { key: 'wire.ok', tone: 'ok' } });
    return;
  }
  if (checks === 1) addMistake('wiring_error');
  wiringOk = false;
  if (sliderUnused(wires) && !shortsCell(wires)) {
    useGame.setState({ feedback: { key: 'wire.noSlider', tone: 'warn' } });
    return;
  }
  const name = (t: string) => tr(`term.${t}` as Exp32Key);
  useGame.setState({
    feedback: {
      key: shortsCell(wires) ? 'wire.short' : p.kind === 'missing' ? 'wire.missing' : 'wire.extra',
      tone: 'warn',
      vars: { a: name(p.a), b: name(p.b) },
    },
  });
}

function Panel() {
  const et = useExpT();
  const wires = useRun((s) => s.wires);
  const from = useRun((s) => s.wireFrom);
  return (
    <div className="wire-panel">
      <p className="muted small" data-testid="wire-from">
        {from
          ? et('wire.from', { a: et(`term.${from}` as Exp32Key) })
          : et('wire.count', { n: wires.length })}
      </p>
      <ul className="wire-list">
        {wires.map((w, i) => (
          <li key={`${w.a}-${w.b}`}>
            <span>
              {et(`term.${w.a}` as Exp32Key)} — {et(`term.${w.b}` as Exp32Key)}
            </span>
            <button
              className="btn small icon"
              aria-label={et('wire.remove')}
              data-testid={`remove-wire-${i}`}
              onClick={() => removeWire(i)}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
      <button className="btn primary" data-testid="check-wiring" onClick={checkCircuit}>
        {et('wire.check')}
      </button>
    </div>
  );
}

export const wireStage: StageModule = {
  id: 'wire',
  camera: 'overview',
  titleKey: 'stage.wire.title',
  instrKey: 'stage.wire.instr',
  hintKey: 'stage.wire.hint',
  enter: () => {
    wiringOk =
      wiringProblem(useRun.getState().wires) === null && useRun.getState().wires.length > 0;
  },
  useWaitingFor: () => {
    const et = useExpT();
    useGame((s) => s.feedback);
    useRun((s) => s.wires);
    return wiringOk ? null : { key: 'wait.wire', vars: { check: et('wire.check') } };
  },
  autoFill: () => {
    useRun.setState({ wires: SHEET_WIRES.map((w) => ({ ...w })), wireFrom: null });
    useRun.getState().lab.setWires(SHEET_WIRES);
    checkCircuit();
  },
  Panel,
  Overlay: Schematic,
};
