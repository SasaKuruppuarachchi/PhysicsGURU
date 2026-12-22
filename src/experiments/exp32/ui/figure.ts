/**
 * Figure 32.1, joined up: each part where the sheet has it (key and cell on top, the ammeter on the
 * right, R₁ and the rheostat below, the voltmeter across the rheostat). The signs follow step 1 of
 * the sheet's method (the cell's + to the ammeter's +), as the hint and the intro do.
 */
import type { CircuitFigureSpec } from '../../../ui/circuitFigure';
import { SHEET_WIRES } from '../wiring';

export const FIGURE_32: CircuitFigureSpec = {
  width: 360,
  height: 236,
  at: {
    'cell.+': { x: 264, y: 40, mark: '+', dy: -9 },
    'cell.-': { x: 196, y: 40, mark: '−', dy: -9 },
    'key.a': { x: 70, y: 40 },
    'key.b': { x: 142, y: 40 },
    'amm.+': { x: 326, y: 68, mark: '+', dx: 15, dy: 5 },
    'amm.-': { x: 326, y: 124, mark: '−', dx: 15, dy: 5 },
    'r1.a': { x: 302, y: 152 },
    'r1.b': { x: 232, y: 152 },
    'rh.A': { x: 202, y: 152, mark: 'A', dy: -10 },
    'rh.B': { x: 84, y: 152, mark: 'B', dy: 20 },
    'rh.C': { x: 60, y: 116, mark: 'C', dy: -10 },
    'volt.+': { x: 164, y: 212, mark: '+', dy: -9 },
    'volt.-': { x: 104, y: 212, mark: '−', dy: -9 },
  },
  wires: SHEET_WIRES,
  via: {
    'cell.+|amm.+': [[326, 40]],
    'amm.-|r1.a': [[326, 152]],
    'rh.C|key.a': [
      [30, 116],
      [30, 40],
    ],
    'volt.+|rh.A': [[202, 212]],
    'volt.-|rh.C': [[60, 212]],
  },
};
