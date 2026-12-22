/**
 * Figure 37.1: the driver on top across the wire AB; the Leclanché cell from A (C on the sheet) to
 * D, the box R and k₁ across it, and from D through the protective resistor and the galvanometer to
 * the jockey.
 */
import type { CircuitFigureSpec } from '../../../ui/circuitFigure';
import { SHEET_WIRES } from '../wiring';

export const FIGURE_37: CircuitFigureSpec = {
  width: 360,
  height: 232,
  at: {
    'k3.b': { x: 70, y: 34 },
    'k3.a': { x: 134, y: 34 },
    'acc.+': { x: 206, y: 34, mark: '+', dy: -9 },
    'acc.-': { x: 270, y: 34, mark: '−', dy: -9 },
    'pot.A': { x: 30, y: 88, mark: 'A', dx: -16, dy: 5 },
    'pot.B': { x: 330, y: 88, mark: 'B', dx: 16, dy: 5 },
    'L.+': { x: 58, y: 156, mark: '+', dy: -9 },
    'L.-': { x: 178, y: 156, mark: '−', dy: -9 },
    'box.a': { x: 72, y: 210 },
    'box.b': { x: 108, y: 210 },
    'k1.a': { x: 120, y: 210 },
    'k1.b': { x: 178, y: 210 },
    'prot.a': { x: 198, y: 156 },
    'prot.b': { x: 246, y: 156 },
    'galvo.a': { x: 258, y: 156 },
    'galvo.b': { x: 306, y: 156 },
    jockey: { x: 306, y: 122, mark: 'J', dx: 15, dy: 5 },
  },
  wires: SHEET_WIRES,
  via: {
    'k3.b|pot.A': [[30, 34]],
    'acc.-|pot.B': [[330, 34]],
    'pot.A|L.+': [[30, 156]],
    'L.+|box.a': [[58, 210]],
  },
};
