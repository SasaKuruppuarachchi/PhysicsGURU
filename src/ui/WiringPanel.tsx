/**
 * The panel of a wiring step with a finished diagram (sheets 32–37): check the circuit and look at
 * the diagram side by side, above the list of wires, so a growing list never pushes them away.
 */
import type { Wire } from '../sim/wiring';

export function WiringPanel(props: {
  wires: readonly Wire[];
  /** a terminal's name */
  name: (id: string) => string;
  /** what to do now: the first terminal chosen, or how many wires there are */
  status: string;
  diagram: boolean;
  onDiagram: () => void;
  onCheck: () => void;
  onRemove: (i: number) => void;
  words: { check: string; diagram: string; remove: string };
}) {
  return (
    <div className="wire-panel">
      <div className="wire-actions">
        <button
          className={'btn' + (props.diagram ? ' active' : '')}
          aria-pressed={props.diagram}
          data-testid="show-diagram"
          onClick={props.onDiagram}
        >
          {props.words.diagram}
        </button>
        <button
          className={'btn' + (props.diagram ? '' : ' primary')}
          data-testid="check-wiring"
          onClick={props.onCheck}
        >
          {props.words.check}
        </button>
      </div>
      <p className="muted small" data-testid="wire-from">
        {props.status}
      </p>
      <ul className="wire-list">
        {props.wires.map((w, i) => (
          <li key={`${w.a}-${w.b}`}>
            <span>
              {props.name(w.a)} — {props.name(w.b)}
            </span>
            <button
              className="btn small icon"
              aria-label={props.words.remove}
              data-testid={`remove-wire-${i}`}
              onClick={() => props.onRemove(i)}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
