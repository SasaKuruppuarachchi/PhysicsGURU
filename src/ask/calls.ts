/** Hooks for calling the server from the "Ask a teacher" screens. */
import { useCallback, useEffect, useState } from 'react';
import { codeOf } from './store';

/** Run a call to the server: busy while it runs, its reason when it is refused. */
export function useCall() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = useCallback(async (f: () => Promise<unknown>): Promise<boolean> => {
    setBusy(true);
    setError(null);
    try {
      await f();
      return true;
    } catch (e) {
      setError(codeOf(e));
      return false;
    } finally {
      setBusy(false);
    }
  }, []);
  return { busy, error, run };
}

/** What the server answers to `load`, and a way to ask again. `load` must be stable. */
export function useLoad<D>(load: () => Promise<D>) {
  const [data, setData] = useState<D | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    let live = true;
    load().then(
      (d) => {
        if (!live) return;
        setData(d);
        setError(null);
      },
      (e: unknown) => live && setError(codeOf(e)),
    );
    return () => {
      live = false;
    };
  }, [load, n]);
  const again = useCallback(() => setN((x) => x + 1), []);
  return { data, error, again };
}
