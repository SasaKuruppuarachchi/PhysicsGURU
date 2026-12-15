/** `?debug=1` enables developer tools (skip-to-stage, auto-fill, scene controls, perf overlay).
 * The tools live in src/debug and are loaded lazily, so normal use never downloads them. */
export const DEBUG =
  typeof location !== 'undefined' && new URLSearchParams(location.search).has('debug');
