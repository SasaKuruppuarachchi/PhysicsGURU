/** What the student does on the bench in the reading step: rheostat, key, ranges, leads. */
import type { Meter } from '../../sim/viLab';
import { patchProcedure, useGame } from './game';
import { touch, useRun } from './run';

/** Move the rheostat's slider to s (0 at end A, 1 at end B). */
export function setSlider(s: number): void {
  useRun.getState().lab.setSlider(s);
  touch();
}

export function nudgeSlider(d: number): void {
  const lab = useRun.getState().lab;
  setSlider(Math.round((lab.state.slider + d) * 1000) / 1000);
}

/** The tap key: down while the student holds it. */
export function pressKey(down: boolean): void {
  useRun.getState().lab.pressKey(down);
  touch();
}

export function setRange(m: Meter, range: number): void {
  useRun.getState().lab.setRange(m, range);
  useRun.setState({ seen: null });
  touch();
}

/** Swap a meter's two leads (after it read backwards). */
export function swapLeads(m: Meter): void {
  const swap = (t: string) => (t === `${m}.+` ? `${m}.-` : t === `${m}.-` ? `${m}.+` : t);
  const wires = useRun.getState().wires.map((w) => ({ a: swap(w.a), b: swap(w.b) }));
  const backwards = useRun.getState().backwards.filter((b) => b !== m);
  useRun.setState({ wires, seen: null, backwards });
  useRun.getState().lab.setWires(wires);
  patchProcedure({ leadSwaps: useGame.getState().procedure.leadSwaps + 1 });
  useGame.setState({ feedback: null });
  touch();
}
