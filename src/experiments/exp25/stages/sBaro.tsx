import type { StageModule } from '../../../engine/stages';
import { useGame } from '../game';
import { useExpT } from '../i18n';
import { baroReading, pointerReading, submitMark } from '../readings';
import { TubeZoom } from '../ui/TubeZoom';
import { useRun } from '../run';

export function openMark(kind: 'atmosphere' | 'pointer'): void {
  useGame.setState({ reading: { kind }, feedback: null });
}

/** Practice: read a mark again (the mistake stays recorded). */
function readAgain(kind: 'atmosphere' | 'pointer'): void {
  const g = useGame.getState();
  useGame.setState({ readings: { ...g.readings, [kind]: null }, feedback: null });
}

/** The barometer's scale round the mercury's top, and the rule round the pointer's tip. */
export function BaroZooms() {
  const et = useExpT();
  const atm = useRun((s) => s.lab.hidden.atmosphere);
  const P = pointerReading();
  return (
    <div className="zoom-pair">
      <figure>
        <TubeZoom
          centre={Math.round(atm / 10) * 10 + 4}
          half={16}
          mercury={atm}
          label={et('baro.aria')}
          testId="baro-zoom"
        />
        <figcaption>{et('baro.caption')}</figcaption>
      </figure>
      <figure>
        <TubeZoom
          centre={P + 6}
          half={16}
          mercury={useRun.getState().lab.levels().c}
          pointer={P}
          label={et('pointer.aria')}
          testId="pointer-zoom"
        />
        <figcaption>{et('pointer.caption')}</figcaption>
      </figure>
    </div>
  );
}

function MarkRow({ kind }: { kind: 'atmosphere' | 'pointer' }) {
  const et = useExpT();
  const v = useGame((g) => g.readings[kind]);
  const practice = useGame((g) => g.mode === 'practice');
  const label = kind === 'atmosphere' ? et('baro.read') : et('pointer.read');
  if (!v)
    return (
      <button className="btn primary" data-testid={`read-${kind}`} onClick={() => openMark(kind)}>
        📏 {label}
      </button>
    );
  const good = Math.abs(v.value - v.truth) <= (kind === 'atmosphere' ? 0.5 : 1) + 1e-9;
  return (
    <p data-testid={`${kind}-recorded`}>
      <span className="done-tag" aria-hidden>
        ✓
      </span>{' '}
      {kind === 'atmosphere'
        ? et('baro.value', { v: v.value })
        : et('pointer.value', { v: v.value })}{' '}
      {good ? '✓' : '⚠'}
      {practice && !good && (
        <button className="btn" data-testid={`again-${kind}`} onClick={() => readAgain(kind)}>
          ↺ {et('level.readAgain')}
        </button>
      )}
    </p>
  );
}

function Panel() {
  return (
    <div className="stack">
      <MarkRow kind="atmosphere" />
      <MarkRow kind="pointer" />
    </div>
  );
}

export const baroStage: StageModule = {
  id: 'baro',
  camera: 'baro',
  titleKey: 'stage.baro.title',
  instrKey: 'stage.baro.instr',
  hintKey: 'stage.baro.hint',
  useWaitingFor: () => {
    const r = useGame((g) => g.readings);
    if (!r.atmosphere) return 'wait.baro';
    return r.pointer ? null : 'wait.pointer';
  },
  autoFill: () => {
    submitMark('atmosphere', baroReading());
    submitMark('pointer', pointerReading());
  },
  Panel,
};
