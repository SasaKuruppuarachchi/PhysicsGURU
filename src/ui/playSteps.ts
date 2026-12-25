/** Plays a list of things to do, each some ms after the one before, then `end`. Returns the stop. */
export type Step = readonly [ms: number, run: () => void];

export function playSteps(steps: readonly Step[], end: () => void): () => void {
  let timer = 0;
  const next = (i: number) => {
    const step = steps[i];
    if (!step) return end();
    timer = window.setTimeout(() => {
      step[1]();
      next(i + 1);
    }, step[0]);
  };
  next(0);
  return () => clearTimeout(timer);
}
