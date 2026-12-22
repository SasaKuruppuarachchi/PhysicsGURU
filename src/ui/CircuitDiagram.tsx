/**
 * The finished circuit diagram of a wiring step (sheets 32–34). It fills the board's place: first
 * when the step opens, later from the "circuit diagram" button in the panel.
 */
import type { ReactNode } from 'react';
import { wirePoints, wireKey, type CircuitFigureSpec } from './circuitFigure';
import { INK } from './circuitSymbols';

export function CircuitDiagram(props: {
  figure: CircuitFigureSpec;
  /** the circuit in words, for a screen reader */
  label: string;
  /** the button that goes to the board */
  close: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const f = props.figure;
  return (
    <div className="circuit-diagram" data-testid="circuit-diagram">
      <svg viewBox={`0 0 ${f.width} ${f.height}`} role="img" aria-label={props.label}>
        {f.wires.map((w) => (
          <polyline
            key={wireKey(w)}
            points={wirePoints(f, w)
              .map((p) => p.join(','))
              .join(' ')}
            fill="none"
            stroke={INK}
            strokeWidth={2}
            strokeLinejoin="round"
          />
        ))}
        {props.children}
        {Object.entries(f.at).map(([id, t]) => (
          <g key={id}>
            <circle cx={t.x} cy={t.y} r={4.5} fill="#d1aa4a" stroke="#5a4a1a" strokeWidth={1.5} />
            {t.mark && (
              <text
                x={t.x + (t.dx ?? 0)}
                y={t.y + (t.dy ?? 0)}
                textAnchor="middle"
                className="term-mark"
              >
                {t.mark}
              </text>
            )}
          </g>
        ))}
      </svg>
      <button className="btn primary" data-testid="diagram-close" onClick={props.onClose}>
        {props.close}
      </button>
    </div>
  );
}
