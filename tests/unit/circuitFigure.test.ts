/**
 * The finished circuit diagrams of sheets 32–37 (D74, D75): each shows every terminal of the board and a
 * circuit that the wiring check accepts, and no wire runs through a terminal it does not join.
 */
import { describe, expect, it } from 'vitest';
import { wirePoints, wireKey, type CircuitFigureSpec } from '../../src/ui/circuitFigure';
import { bridgeFigure } from '../../src/ui/bridgeFigure';
import { FIGURE_32 } from '../../src/experiments/exp32/ui/figure';
import * as w32 from '../../src/experiments/exp32/wiring';
import * as w33 from '../../src/experiments/exp33/wiring';
import { FIGURE_35 } from '../../src/experiments/exp35/ui/figures';
import { FIGURE_37 } from '../../src/experiments/exp37/ui/figure';
import * as w34 from '../../src/experiments/exp34/wiring';
import * as w35 from '../../src/experiments/exp35/wiring';
import * as w37 from '../../src/experiments/exp37/wiring';

const CASES: [string, CircuitFigureSpec, readonly string[], typeof w33.wiringProblem][] = [
  ['32', FIGURE_32, w32.TERMINALS, w32.wiringProblem],
  ['33', bridgeFigure(w33.SHEET_WIRES), w33.TERMINALS, w33.wiringProblem],
  ['34', bridgeFigure(w34.SHEET_WIRES), w34.TERMINALS, w34.wiringProblem],
  ['35 (a)', FIGURE_35.a, w35.TERMINALS, (w) => w35.wiringProblem(w, 'a')],
  ['35 (b)', FIGURE_35.b, w35.TERMINALS, (w) => w35.wiringProblem(w, 'b')],
  ['37', FIGURE_37, w37.TERMINALS, w37.wiringProblem],
];

/** distance from p to the piece a–b */
function dist(p: { x: number; y: number }, a: readonly number[], b: readonly number[]): number {
  const [ax, ay, bx, by] = [a[0]!, a[1]!, b[0]!, b[1]!];
  const len2 = (bx - ax) ** 2 + (by - ay) ** 2;
  const t = len2
    ? Math.max(0, Math.min(1, ((p.x - ax) * (bx - ax) + (p.y - ay) * (by - ay)) / len2))
    : 0;
  return Math.hypot(p.x - ax - t * (bx - ax), p.y - ay - t * (by - ay));
}

describe.each(CASES)('circuit diagram of sheet %s', (_id, fig, terminals, problem) => {
  it('has every terminal, inside the picture', () => {
    expect(Object.keys(fig.at).sort()).toEqual([...terminals].sort());
    for (const p of Object.values(fig.at)) {
      expect(p.x).toBeGreaterThan(10);
      expect(p.x).toBeLessThan(fig.width - 10);
      expect(p.y).toBeGreaterThan(10);
      expect(p.y).toBeLessThan(fig.height - 10);
    }
  });

  it('is a circuit the check accepts, and every bend belongs to one of its wires', () => {
    expect(problem(fig.wires)).toBeNull();
    const keys = fig.wires.map(wireKey);
    for (const k of Object.keys(fig.via)) expect(keys).toContain(k);
  });

  it('draws wires level or upright, clear of the terminals they do not join', () => {
    for (const w of fig.wires) {
      const pts = wirePoints(fig, w);
      for (let i = 1; i < pts.length; i++) {
        const [a, b] = [pts[i - 1]!, pts[i]!];
        expect(a[0] === b[0] || a[1] === b[1], `${wireKey(w)} piece ${i}`).toBe(true);
        for (const [id, p] of Object.entries(fig.at))
          if (id !== w.a && id !== w.b)
            expect(dist(p, a, b), `${wireKey(w)} by ${id}`).toBeGreaterThan(9);
      }
    }
  });
});
