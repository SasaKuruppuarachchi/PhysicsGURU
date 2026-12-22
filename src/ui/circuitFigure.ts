/**
 * A finished circuit diagram as data (sheets 32–37): where each terminal is and the way of each
 * wire. The wires are the sheet's own list (the one the check and auto-fill use), so the diagram
 * cannot show another circuit; `tests/unit/circuitFigure.test.ts` holds every figure to that.
 */
import type { Wire } from '../sim/wiring';

export interface FigurePoint {
  x: number;
  y: number;
  /** a symbol beside it (+, −, A, B, O) and where it goes */
  mark?: string;
  dx?: number;
  dy?: number;
}

export interface CircuitFigureSpec {
  width: number;
  height: number;
  at: Record<string, FigurePoint>;
  wires: readonly Wire[];
  /** corners of a wire, by `wireKey`; a wire that is not here runs straight */
  via: Record<string, readonly (readonly [number, number])[]>;
}

export const wireKey = (w: Wire): string => `${w.a}|${w.b}`;

/** The points a wire goes through, from terminal to terminal. */
export function wirePoints(f: CircuitFigureSpec, w: Wire): (readonly [number, number])[] {
  const a = f.at[w.a]!;
  const b = f.at[w.b]!;
  return [[a.x, a.y], ...(f.via[wireKey(w)] ?? []), [b.x, b.y]];
}
