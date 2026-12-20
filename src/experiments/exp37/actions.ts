/**
 * What the student does with the apparatus: the keys (k₃ the driver, k₁ the box R across the
 * cell, k₂ the protective resistor's short), the box R's plugs and the jockey. A tap puts the
 * jockey down for a moment; moving it while it is down drags it along the wire.
 */
import { POT_PARAMS } from '../../sim/potParams';
import { CONFIG } from './content';
import { touch, useRun } from './run';
import { addMistake, notify, useGame } from './game';

const lab = () => useRun.getState().lab;

/** the box R's coils, Ω */
export const COILS = POT_PARAMS.boxCoils;

/** A change to the circuit: the ends must be tried again before "no balance" can be said. */
function changed(): void {
  useRun.setState({ endSides: { A: 0, B: 0 } });
}

/** k₃: the driver's key. */
export function setDriverKey(closed: boolean): void {
  lab().setDriverKey(closed);
  changed();
  touch();
}

/** k₂: shorts the protective resistor (the galvanometer at full sensitivity). */
export function setShort(closed: boolean): void {
  lab().setShortProtect(closed);
  touch();
}

/** k₁: the box R across the cell (current flows through the cell while it is closed). */
export function setLoad(closed: boolean): void {
  lab().setLoad(closed);
  changed();
  touch();
}

export function loadOn(): boolean {
  const b = lab().state.branch;
  return b.kind === 'internal' && b.load;
}

/** The box R's plugs (true = pulled out, the coil in the circuit). */
export function plugsOut(): readonly boolean[] {
  const b = lab().state.branch;
  return b.kind === 'internal' ? b.plugsOut : COILS.map(() => false);
}

export function setPlug(i: number, out: boolean): void {
  lab().setPlug(i, out);
  changed();
  touch();
}

/** R the plugs make, Ω. */
export function boxR(): number {
  return lab().boxR();
}

/** Pull out exactly the plugs that make R (largest coil first). */
export function setRTo(ohms: number): void {
  lab().setBoxTo(ohms);
  changed();
  touch();
}

/** Lift the jockey now (ends a tap or a hold). */
export function liftJockey(): void {
  lab().press(false);
  useRun.setState({ tapLeft: null, holdFor: null });
  touch();
}

/** Move the jockey lifted to x, cm (the nudge buttons). */
export function moveLifted(x: number): void {
  if (lab().state.pressed) liftJockey();
  lab().moveJockey(Math.round(x * 100) / 100);
  touch();
}

/** Tap the jockey where it is: down for a moment, then up by itself. */
export function tapHere(): void {
  if (lab().state.pressed) return;
  pressDown();
  useRun.setState({ tapLeft: CONFIG.minTap * 1.7, holdFor: null });
}

/** within this of an end, a touch counts as trying that end, cm */
const END_CM = 30;

function pressDown(): void {
  const l = lab();
  l.press(true);
  // the first touch after a change with k₂ closed: no protection for the galvanometer
  if (l.state.log.noProtection > 0) addMistake('no_protection');
  const side = Math.sign(l.targetDeflection());
  const ends = useRun.getState().endSides;
  useRun.setState({ lastTouchLoad: loadOn() });
  if (l.state.x <= END_CM) useRun.setState({ endSides: { ...ends, A: side } });
  else if (l.state.x >= l.wireCm - END_CM) useRun.setState({ endSides: { ...ends, B: side } });
  touch();
}

/** Finger down on the wire at x: the jockey goes there lifted, then touches the wire. */
export function wireDown(x: number): void {
  if (lab().state.pressed) liftJockey();
  lab().moveJockey(x);
  pressDown();
  useRun.setState({ holdFor: 0, tapLeft: null });
}

/**
 * Finger moved while down: the jockey lifts and follows the finger, so a slide never reads the
 * needle (sliding a pressed jockey scrapes the wire, and would make the search a sweep).
 */
export function wireMove(x: number): void {
  if (useRun.getState().holdFor === null) return;
  const l = lab();
  // a finger's jitter during a hold is not a slide
  if (l.state.pressed && Math.abs(x - l.state.x) < 0.5) return;
  if (l.state.pressed) l.press(false);
  l.moveJockey(x);
  touch();
}

/** Finger up: a short touch stays down a little longer so the needle can show its side. */
export function wireUp(): void {
  const held = useRun.getState().holdFor;
  if (held === null) return;
  // after a slide: the jockey touches down where the finger left it, as a tap
  if (!lab().state.pressed) {
    pressDown();
    useRun.setState({ holdFor: null, tapLeft: CONFIG.minTap * 1.7 });
    return;
  }
  if (held < CONFIG.minTap) useRun.setState({ holdFor: null, tapLeft: CONFIG.minTap - held });
  else liftJockey();
}

/** The stage owns the balance: only there do taps count. */
export function balancing(): boolean {
  return useGame.getState().stage === 'balance';
}

/**
 * Back to the wires or the box: the keys open by themselves (k₃ so the accumulator does not run
 * down, k₁ so the cell does not), and a notice says so.
 */
export function openKeys(): void {
  const s = lab().state;
  if (!s.driverKey && !s.shortProtect && !loadOn()) return;
  if (s.pressed) liftJockey();
  lab().setDriverKey(false);
  lab().setShortProtect(false);
  lab().setLoad(false);
  changed();
  touch();
  // the notice once per attempt: it teaches the habit, and repeating it every reading would nag
  if (!keysNoticed.has(lab())) notify({ icon: '🔑', lines: [{ key: 'keys.opened' }] });
  keysNoticed.add(lab());
}

const keysNoticed = new WeakSet<object>();
