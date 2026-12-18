import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useLabView } from './labView';

export interface PerfSample {
  fps: number;
  frameMs: number;
  p95Ms: number;
  calls: number;
  triangles: number;
  textures: number;
  geometries: number;
  dpr: number;
}

declare global {
  interface Window {
    __pgPerf?: PerfSample;
  }
}

/**
 * Measures frame time once per second and publishes it on window.__pgPerf (read by the Playwright
 * performance check and the debug overlay). Suggests lite mode if the first seconds are slow.
 */
export function PerfProbe() {
  const { gl } = useThree();
  const times = useRef<number[]>([]);
  const last = useRef(0);
  const windowStart = useRef(0);
  const slowWindows = useRef(0);
  const windows = useRef(0);
  useFrame(() => {
    const now = performance.now();
    if (windowStart.current === 0) {
      windowStart.current = now;
      last.current = now;
      return;
    }
    times.current.push(now - last.current);
    last.current = now;
    if (now - windowStart.current >= 1000) {
      const t = times.current.slice().sort((a, b) => a - b);
      const avg = t.reduce((a, b) => a + b, 0) / Math.max(1, t.length);
      const info = gl.info;
      window.__pgPerf = {
        fps: (t.length * 1000) / (now - windowStart.current),
        frameMs: avg,
        p95Ms: t[Math.floor(t.length * 0.95)] ?? avg,
        calls: info.render.calls,
        triangles: info.render.triangles,
        textures: info.memory.textures,
        geometries: info.memory.geometries,
        dpr: gl.getPixelRatio(),
      };
      windows.current++;
      if (windows.current > 2 && avg > 40) slowWindows.current++;
      if (slowWindows.current >= 3 && !useLabView.getState().suggestLite)
        useLabView.setState({ suggestLite: true });
      times.current = [];
      windowStart.current = now;
    }
  });
  return null;
}
