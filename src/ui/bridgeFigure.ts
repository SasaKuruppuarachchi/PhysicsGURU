/**
 * The metre bridge circuit (sheets 33 and 34) twice: where its terminals are on the wiring board,
 * and the finished diagram. Only what is in the two gaps differs between the sheets.
 */
import type { Wire } from '../sim/wiring';
import type { CircuitFigureSpec } from './circuitFigure';

/** heights on the board: the copper strip and the bridge wire */
export const BOARD = { height: 278, top: 112, wire: 190 };

export const BRIDGE_POS: Record<string, [number, number, string?]> = {
  'cell.+': [60, 38, '+'],
  'cell.-': [124, 38, '−'],
  'k2.a': [228, 38],
  'k2.b': [292, 38],
  'bridge.A': [30, 138, 'A'],
  'bridge.B': [330, 138, 'B'],
  'bridge.O': [180, 112, 'O'],
  'galvo.a': [122, 252],
  'galvo.b': [176, 252],
  'prot.a': [222, 252],
  'prot.b': [272, 252],
  jockey: [318, 214],
};

export const FIGURE = { top: 100, wire: 214 };

export function bridgeFigure(wires: readonly Wire[]): CircuitFigureSpec {
  return {
    width: 360,
    height: 236,
    at: {
      'cell.+': { x: 84, y: 36, mark: '+', dy: -9 },
      'cell.-': { x: 148, y: 36, mark: '−', dy: -9 },
      'k2.a': { x: 212, y: 36 },
      'k2.b': { x: 276, y: 36 },
      'bridge.A': { x: 30, y: 100, mark: 'A', dx: -16, dy: 5 },
      'bridge.B': { x: 330, y: 100, mark: 'B', dx: 16, dy: 5 },
      'bridge.O': { x: 180, y: 100, mark: 'O', dx: 0, dy: -12 },
      'galvo.a': { x: 118, y: 164 },
      'galvo.b': { x: 172, y: 164 },
      'prot.a': { x: 202, y: 164 },
      'prot.b': { x: 252, y: 164 },
      jockey: { x: 284, y: 180, mark: 'J', dx: 15, dy: 5 },
    },
    wires,
    via: {
      'cell.+|bridge.A': [[30, 36]],
      'k2.b|bridge.B': [[330, 36]],
      'bridge.O|galvo.a': [
        [180, 126],
        [92, 126],
        [92, 164],
      ],
      'prot.b|jockey': [[284, 164]],
    },
  };
}
