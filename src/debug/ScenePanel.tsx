/** ?debug=1 panel for any experiment: fps, auto-fill, skip to a stage, plus the experiment's rows. */
import { useEffect, useState, type ComponentType } from 'react';
import { useStore } from 'zustand';
import { useLab } from '../engine/lab';

export default function ScenePanel({ Extra }: { Extra?: ComponentType }) {
  const lab = useLab();
  const stage = useStore(lab.session, (s) => s.stage);
  const [open, setOpen] = useState(false);
  const [perf, setPerf] = useState(window.__pgPerf);
  useEffect(() => {
    const id = window.setInterval(() => setPerf(window.__pgPerf), 1000);
    return () => window.clearInterval(id);
  }, []);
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
          <div className="row">
            <button data-testid="debug-autofill" onClick={() => lab.stages[stage]?.autoFill?.()}>
              auto-fill {stage}
            </button>
            {lab.ids.map((id) => (
              <button
                key={id}
                data-testid={`debug-skip-${id}`}
                onClick={() => void lab.flow.skipTo(id)}
              >
                →{id}
              </button>
            ))}
          </div>
          {Extra && <Extra />}
        </>
      )}
    </div>
  );
}
