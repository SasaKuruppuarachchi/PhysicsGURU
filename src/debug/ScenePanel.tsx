/* Developer-only panel (?debug=1). English only, not translated: never shown to students. */
import { useEffect, useState } from 'react';
import { useRun, type Speed } from '../experiments/exp26/run';
import { CAMERA_PRESETS, type CameraPresetId } from '../experiments/exp26/scene/cameras';
import { ridersFor } from '../sim/instruments';
import { SETUP_ITEMS } from '../experiments/exp26/scene/layout';

export default function ScenePanel() {
  const run = useRun();
  const [perf, setPerf] = useState(window.__pgPerf);
  useEffect(() => {
    const id = window.setInterval(() => setPerf(window.__pgPerf), 1000);
    return () => window.clearInterval(id);
  }, []);
  const s = run.lab.state;
  return (
    <div className="debug-panel" data-testid="debug-panel">
      <div>
        t={s.t.toFixed(1)}s hw={s.heaterWaterTemp.toFixed(1)} Ts={s.sampleTemp.toFixed(2)} θ=
        {s.waterTemp.toFixed(2)} {run.lab.hidden.material}
      </div>
      {perf && (
        <div data-testid="perf">
          {perf.fps.toFixed(0)} fps · {perf.frameMs.toFixed(1)} ms · p95 {perf.p95Ms.toFixed(1)} ·{' '}
          {perf.calls} calls · {perf.triangles} tris · dpr {perf.dpr}
        </div>
      )}
      <div className="row">
        {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((c) => (
          <button key={c} onClick={() => run.set({ camera: c, zoom: null })}>
            {c}
          </button>
        ))}
        <button onClick={() => run.set({ zoom: 'steam', eyeOffset: 0 })}>zoom steam</button>
        <button onClick={() => run.set({ zoom: 'calorimeter', eyeOffset: 0 })}>zoom cal</button>
      </div>
      <div className="row">
        {([1, 10, 30] as Speed[]).map((v) => (
          <button key={v} onClick={() => run.set({ speed: v })}>
            ×{v}
          </button>
        ))}
        <button onClick={() => run.lab.setBurner(!s.burnerOn)}>burner</button>
        <button onClick={() => run.set({ lidOpen: !run.lidOpen })}>lid</button>
        <button onClick={() => run.lab.pourWater(run.lab.waterMassForGap(0.0125) - s.waterMass)}>
          fill
        </button>
        <button onClick={() => run.set({ pouring: !run.pouring })}>pour anim</button>
        <button onClick={() => run.set({ stirUntil: s.t + 5 })}>stir</button>
        <button
          onClick={() => {
            const at = run.calorimeterAt === 'stand' ? 'balance' : 'stand';
            run.set({
              calorimeterAt: at,
              riders: at === 'balance' ? ridersFor(run.lab.massWithSample * 1000) : run.riders,
            });
          }}
        >
          weigh
        </button>
        <button
          onClick={() => {
            run.set({
              stopperOpen: 1,
              pieces: { where: 'falling', progress: 0 },
              lidOpen: true,
              stopwatchStart: s.t,
            });
            let p = 0;
            const id = window.setInterval(() => {
              p += 0.05;
              run.set({
                pieces: { where: p >= 1 ? 'calorimeter' : 'falling', progress: Math.min(1, p) },
              });
              if (p >= 1) {
                window.clearInterval(id);
                const r = run.lab.transfer(1);
                if (r.splashed) run.set({ splashCount: run.splashCount + 1 });
              }
            }, 50);
          }}
        >
          transfer
        </button>
        <button
          onClick={() =>
            run.set({
              placed: Object.fromEntries(
                SETUP_ITEMS.map((k) => [k, !run.placed[k]]),
              ) as typeof run.placed,
            })
          }
        >
          toggle placed
        </button>
      </div>
    </div>
  );
}
