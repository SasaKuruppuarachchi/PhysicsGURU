/**
 * Figures 35.1 and 35.2, circuits (a) and (b): the driver on top across the wire AB, the cells below
 * from A to the two-way key Q, then the galvanometer and the protective resistor to the jockey. E₁
 * is the Leclanché cell, as everywhere in the app (Q25).
 */
import type { CircuitFigureSpec, FigurePoint } from '../../../ui/circuitFigure';
import { SHEET_WIRES, type Circuit } from '../wiring';

const COMMON: Record<string, FigurePoint> = {
  'k1.b': { x: 70, y: 34 },
  'k1.a': { x: 134, y: 34 },
  'acc.+': { x: 206, y: 34, mark: '+', dy: -9 },
  'acc.-': { x: 270, y: 34, mark: '−', dy: -9 },
  'pot.A': { x: 30, y: 88, mark: 'A', dx: -16, dy: 5 },
  'pot.B': { x: 330, y: 88, mark: 'B', dx: 16, dy: 5 },
  'q.C': { x: 170, y: 146, mark: 'C', dy: -10 },
  'q.D': { x: 170, y: 206, mark: 'D', dy: 20 },
  'q.com': { x: 200, y: 176 },
  'galvo.a': { x: 216, y: 176 },
  'galvo.b': { x: 264, y: 176 },
  'prot.a': { x: 282, y: 176 },
  'prot.b': { x: 330, y: 176 },
  jockey: { x: 296, y: 122, mark: 'J', dx: -15, dy: 5 },
};

const VIA_COMMON: CircuitFigureSpec['via'] = {
  'k1.b|pot.A': [[30, 34]],
  'acc.-|pot.B': [[330, 34]],
  'prot.b|jockey': [[330, 122]],
};

export const FIGURE_35: Record<Circuit, CircuitFigureSpec> = {
  a: {
    width: 360,
    height: 232,
    at: {
      ...COMMON,
      'L.+': { x: 62, y: 146, mark: '+', dy: -9 },
      'L.-': { x: 126, y: 146, mark: '−', dy: -9 },
      'D.+': { x: 62, y: 206, mark: '+', dy: -9 },
      'D.-': { x: 126, y: 206, mark: '−', dy: -9 },
    },
    wires: SHEET_WIRES.a,
    via: { ...VIA_COMMON, 'pot.A|L.+': [[30, 146]], 'pot.A|D.+': [[30, 206]] },
  },
  b: {
    width: 360,
    height: 232,
    at: {
      ...COMMON,
      'L.+': { x: 46, y: 206, mark: '+', dy: 20 },
      'L.-': { x: 90, y: 206, mark: '−', dy: 20 },
      'D.-': { x: 108, y: 206, mark: '−', dy: 20 },
      'D.+': { x: 152, y: 206, mark: '+', dy: 20 },
    },
    wires: SHEET_WIRES.b,
    via: { ...VIA_COMMON, 'pot.A|L.+': [[30, 206]], 'L.-|q.C': [[90, 146]] },
  },
};
