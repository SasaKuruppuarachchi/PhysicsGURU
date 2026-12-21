/**
 * 22(i), the rough focal length: the lens turned to a far window, the card slid until the
 * window's picture on it is sharp, and the distance from the lens to the card read. It sets the
 * object distances suggested for the six real images (u must be well beyond f).
 */
import type { StageModule } from '../../../engine/stages';
import { useGame } from '../game';
import { useRun } from '../run';
import { lookSoon } from '../../../engine/labView';
import { useExpT } from '../i18n';
import { range, setCard } from '../actions';
import { BenchSlide } from '../ui/BenchSlide';
import { cardDefocus } from '../view';
import { CONFIG, LENS_AT } from '../content';
import { truthOf } from '../readings';
import { addMistake } from '../game';

/** Ask for the distance (practice: only once the picture is sharp). */
export function readRough(): void {
  const run = useRun.getState();
  if (run.card === null) return;
  const sharp = cardDefocus(run.bench, run.card) <= CONFIG.sharpWithin;
  if (!sharp && useGame.getState().mode === 'practice') {
    useGame.setState({ feedback: { key: 'rough.blurred', tone: 'warn' } });
    return;
  }
  useGame.setState({ reading: { q: 'rough' }, feedback: null });
}

/** The distance typed: kept with the true |f| (the score looks at how it was read). */
export function submitRough(value: number): boolean {
  const run = useRun.getState();
  const truth = truthOf('rough');
  if (truth === null || run.card === null) return false;
  const ok = Math.abs(value - truth) <= CONFIG.readTol + 1e-9;
  // practice: a misread distance is not kept; the pad stays open with how to read it
  if (!ok && useGame.getState().mode === 'practice') return false;
  if (!ok) addMistake('reading_error', value - truth);
  useGame.setState({
    rough: {
      value: Math.round(value * 10) / 10,
      truth: Math.round(Math.abs(run.bench.hidden.f) * 100) / 100,
      card: run.card,
    },
    reading: null,
  });
  return ok;
}

function Panel() {
  const et = useExpT();
  useRun((s) => s.ver);
  const card = useRun((s) => s.card);
  const rough = useGame((s) => s.rough);
  if (card === null) return null;
  return (
    <div className="image-panel">
      <BenchSlide
        label={et('item.card')}
        testId="slide-card"
        at={card}
        range={range('card')}
        onChange={setCard}
      />
      {rough ? (
        <p className="done-line" data-testid="rough-done">
          ✓ {et('rough.done', { f: rough.value })}
        </p>
      ) : (
        <button className="btn primary" data-testid="read-rough" onClick={readRough}>
          {et('rough.read')}
        </button>
      )}
    </div>
  );
}

export const roughStage: StageModule = {
  id: 'rough',
  camera: 'card',
  titleKey: 'stage.rough.title',
  instrKey: 'stage.rough.instr',
  hintKey: 'stage.rough.hint',
  sheet: 'mid',
  enter: () => {
    if (useRun.getState().card === null) useRun.setState({ card: LENS_AT - 25 });
    lookSoon();
  },
  useWaitingFor: () => {
    const et = useExpT();
    const done = useGame((s) => s.rough !== null);
    return done ? null : { key: 'wait.rough', vars: { read: et('rough.read') } };
  },
  autoFill: () => {
    const b = useRun.getState().bench;
    setCard(b.centre() - Math.abs(b.hidden.f));
    submitRough(truthOf('rough')!);
  },
  Panel,
};
