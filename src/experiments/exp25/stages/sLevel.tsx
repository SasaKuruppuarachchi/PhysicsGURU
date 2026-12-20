import type { StageModule } from '../../../engine/stages';
import { touch, useRun } from '../run';
import { currentTrial, hOf, patchTrial, useGame } from '../game';
import { useExpT } from '../i18n';
import { GAS_PARAMS } from '../../../sim/gasParams';
import { mReading, notReady, readingGood, submitLevel, thermoReading } from '../readings';
import { BathControls, BathReadout } from './bathControls';
import { LimbControls } from './LimbControls';
import { offerStop } from '../trials';
import { TubeZoom } from '../ui/TubeZoom';

/** Practice: clear this point's M and θ and read again (the mistake stays recorded). */
function readAgain(): void {
  patchTrial({ m: null, theta: null, offMark: null, gasLag: null });
  useGame.setState({ feedback: null });
}

export function openLevelReading(): void {
  // practice says so before any typing (teen tester round 10)
  if (useGame.getState().mode === 'practice' && notReady() === 'offMark') {
    useGame.setState({ feedback: { key: 'level.refused.offMark', tone: 'warn' } });
    return;
  }
  useGame.setState({ reading: { kind: 'm' }, feedback: null });
}

/** Where the mercury in C is against P, in words (with the arrow: not colour alone). */
function MarkLine() {
  const et = useExpT();
  useRun((s) => s.ver);
  useRun((s) => s.hudTick);
  const off = useRun.getState().lab.offMark();
  const tol = GAS_PARAMS.tags.offMarkMm;
  if (Math.abs(off) <= tol)
    return (
      <p data-testid="mark-ok">
        <span className="done-tag" aria-hidden>
          ✓
        </span>{' '}
        {et('level.atMark')}
      </p>
    );
  const practice = useGame.getState().mode === 'practice';
  return (
    <p className="bath-warn" data-testid="mark-off" role="status">
      {off < 0 ? '⬇️' : '⬆️'}{' '}
      {practice
        ? et(off < 0 ? 'level.belowRaise' : 'level.aboveLower', { d: Math.abs(off).toFixed(0) })
        : et(off < 0 ? 'level.below' : 'level.above')}
    </p>
  );
}

/** The two limbs seen close against the rule: C round the pointer, M round its level. */
export function LevelZooms() {
  const et = useExpT();
  useRun((s) => s.ver);
  useRun((s) => s.hudTick);
  const l = useRun.getState().lab.levels();
  const P = GAS_PARAMS.pointerMm;
  return (
    <div className="zoom-pair">
      <figure>
        <TubeZoom
          centre={P}
          half={14}
          mercury={l.c}
          pointer={P}
          label={et('zoomC.aria')}
          testId="zoom-c"
        />
        <figcaption>{et('zoomC.caption')}</figcaption>
      </figure>
      <figure>
        <TubeZoom
          centre={Math.round(l.m / 5) * 5}
          half={14}
          mercury={l.m}
          label={et('zoomM.aria')}
          testId="zoom-m"
        />
        <figcaption>{et('zoomM.caption')}</figcaption>
      </figure>
    </div>
  );
}

function Panel() {
  const et = useExpT();
  const t = useGame((g) => currentTrial(g));
  const practice = useGame((g) => g.mode === 'practice');
  const good = useGame((g) => readingGood(currentTrial(g)));
  const h = useGame((g) => hOf(currentTrial(g), g));
  return (
    <div className="balance-panel">
      <LimbControls />
      <MarkLine />
      {t.m && t.theta ? (
        <p data-testid="level-recorded">
          <span className="done-tag" aria-hidden>
            ✓
          </span>{' '}
          M = {t.m.value.toFixed(0)} mm · θ = {t.theta.value.toFixed(1)} °C
          {h !== null && ` · h = ${h.toFixed(0)} mm`} {good ? '✓' : '⚠'}
          {practice && !good && (
            <button className="btn" data-testid="read-again" onClick={readAgain}>
              ↺ {et('level.readAgain')}
            </button>
          )}
        </p>
      ) : (
        <button className="btn primary" data-testid="read-level" onClick={openLevelReading}>
          📏 {et('level.read')}
        </button>
      )}
      <div className="card bath-mini">
        <BathReadout />
        <BathControls speedOk={false} />
      </div>
    </div>
  );
}

export const levelStage: StageModule = {
  id: 'level',
  camera: 'manometer',
  sheet: 'mid',
  titleKey: 'stage.level.title',
  instrKey: 'stage.level.instr',
  hintKey: 'stage.level.hint',
  useWaitingFor: () => {
    const t = useGame((g) => currentTrial(g));
    useRun((s) => s.ver);
    useRun((s) => s.hudTick);
    if (t.m && t.theta) return null;
    const off = useRun.getState().lab.offMark();
    return Math.abs(off) > GAS_PARAMS.tags.offMarkMm ? 'wait.mark' : 'wait.level';
  },
  beforeNext: async () => {
    await offerStop();
    return true;
  },
  autoFill: () => {
    const lab = useRun.getState().lab;
    lab.setLimb(lab.limbForMark());
    touch();
    submitLevel(mReading(), thermoReading());
  },
  Panel,
};
