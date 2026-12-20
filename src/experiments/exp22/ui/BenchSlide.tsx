/** A slide along the rule for one item: a drag bar and 1 cm / 1 mm steps either way. */
import { RepeatButton } from '../../../ui/RepeatButton';
import { useExpT } from '../i18n';

export function BenchSlide(props: {
  /** translated name of the item */
  label: string;
  testId: string;
  at: number;
  range: [number, number];
  onChange: (x: number) => void;
}) {
  const et = useExpT();
  const { at, range, onChange } = props;
  const step = (d: number) => onChange(Math.round((at + d) * 10) / 10);
  return (
    <div className="bench-slide" data-testid={props.testId}>
      <div className="bench-slide-head">
        <span>{props.label}</span>
        <output className="tabular">{at.toFixed(1)} cm</output>
      </div>
      <div className="bench-slide-row">
        <RepeatButton
          className="icon"
          label={et('slide.left1')}
          testId={`${props.testId}-l1`}
          onStep={() => step(-1)}
        >
          «
        </RepeatButton>
        <RepeatButton className="icon" label={et('slide.left01')} onStep={() => step(-0.1)}>
          ‹
        </RepeatButton>
        <input
          type="range"
          className="bench-range"
          min={range[0]}
          max={range[1]}
          step={0.1}
          value={at}
          aria-label={props.label}
          onChange={(e) => onChange(Number(e.currentTarget.value))}
        />
        <RepeatButton className="icon" label={et('slide.right01')} onStep={() => step(0.1)}>
          ›
        </RepeatButton>
        <RepeatButton
          className="icon"
          label={et('slide.right1')}
          testId={`${props.testId}-r1`}
          onStep={() => step(1)}
        >
          »
        </RepeatButton>
      </div>
    </div>
  );
}
