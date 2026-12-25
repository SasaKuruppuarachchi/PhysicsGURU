let webgl: boolean | undefined;

/**
 * Whether the browser can draw 3D: asked once, and the test's own context is given back. A browser
 * keeps about 16 contexts and drops the oldest, so asking on every render took the lab's own away
 * (the 3D view went blank after a few taps on the sheet).
 */
export function webglAvailable(): boolean {
  if (webgl === undefined) {
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2') ?? c.getContext('webgl');
      webgl = !!gl;
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      webgl = false;
    }
  }
  return webgl;
}
