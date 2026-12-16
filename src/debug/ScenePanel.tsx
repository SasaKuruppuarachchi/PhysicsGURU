/* Developer-only panel (?debug=1). English only, not translated: never shown to students. */
import { useEffect, useState } from 'react';
import { useRun, type Speed } from '../experiments/exp26/run';
import { useGame } from '../experiments/exp26/game';
import { CAMERA_PRESETS, type CameraPresetId } from '../experiments/exp26/scene/cameras';
import { STAGE_IDS } from '../experiments/exp26/content';
import { STAGES } from '../experiments/exp26/stages';
import { skipTo } from '../experiments/exp26/flow';
import { trueReading } from '../experiments/exp26/truth';

export default function ScenePanel() {
  const run = useRun();
  const stage = useGame((s) => s.stage);
  const mistakes = useGame((s) => s.mistakes);
  const [open, setOpen] = useState(false);
  const [perf, setPerf] = useState(window.__pgPerf);
  useEffect(() => {
    const id = window.setInterval(() => setPerf(window.__pgPerf), 1000);
    return () => window.clearInterval(id);
  }, []);
  const s = run.lab.state;
  return (
    <div className={'debug-panel' + (open ? ' open' : '')} data-testid="debug-panel">
      <button onClick={() => setOpen(!open)}>{open ? 'debug ▾' : 'debug ▸'}</button>
      {perf && (
        <span data-testid="perf">
          {' '}
          {perf.fps.toFixed(0)} fps · {perf.frameMs.toFixed(1)} ms · {perf.calls} calls
        </span>
      )}
      {open && (
        <>
          <div>
            t={s.t.toFixed(1)}s hw={s.heaterWaterTemp.toFixed(1)} Ts={s.sampleTemp.toFixed(2)} θ=
            {s.waterTemp.toFixed(2)} steam={trueReading(run.lab, 'steam')} {run.lab.hidden.material}{' '}
            seed={run.seed}
          </div>
          <div>mistakes: {mistakes.map((m) => m.tag).join(', ') || '—'}</div>
          <div className="row">
            <button data-testid="debug-autofill" onClick={() => STAGES[stage].autoFill?.()}>
              auto-fill {stage}
            </button>
            {STAGE_IDS.map((id) => (
              <button key={id} data-testid={`debug-skip-${id}`} onClick={() => void skipTo(id)}>
                →{id}
              </button>
            ))}
          </div>
          <div className="row">
            {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((c) => (
              <button key={c} onClick={() => run.set({ camera: c, zoom: null })}>
                {c}
              </button>
            ))}
            <button onClick={() => run.set({ zoom: 'steam', eyeOffset: 0 })}>zoom steam</button>
            <button onClick={() => run.set({ zoom: 'calorimeter', eyeOffset: 0 })}>zoom cal</button>
            <button onClick={() => run.set({ zoom: null })}>unzoom</button>
          </div>
          <div className="row">
            {([1, 10, 30] as Speed[]).map((v) => (
              <button key={v} onClick={() => run.set({ speed: v })}>
                ×{v}
              </button>
            ))}
            <button onClick={() => run.lab.setBurner(!s.burnerOn)}>burner</button>
            <button onClick={() => run.set({ lidOpen: !run.lidOpen })}>lid</button>
            <button
              onClick={() => run.lab.pourWater(run.lab.waterMassForGap(0.0125) - s.waterMass)}
            >
              fill
            </button>
          </div>
        </>
      )}
    </div>
  );
}
