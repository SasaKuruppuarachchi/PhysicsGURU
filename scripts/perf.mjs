// Performance check: node scripts/perf.mjs [baseUrl]   (needs `pnpm build && pnpm preview` running)
// Measures fps / frame time / draw calls of the Experiment 26 scene on a phone-sized viewport,
// with and without Chrome DevTools CPU throttling (4×), full and lite mode, GPU and SwiftShader.
import { chromium } from '@playwright/test';

const base = process.argv[2] ?? 'http://localhost:4173';
const GPU = ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'];
const SOFT = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];

async function measure({ label, args, throttle, lite }) {
  const b = await chromium.launch({ args });
  const ctx = await b.newContext({
    viewport: { width: 412, height: 915 },
    deviceScaleFactor: 2.625,
    isMobile: true,
    hasTouch: true,
  });
  await ctx.addInitScript((lite) => {
    localStorage.setItem(
      'pg.settings',
      JSON.stringify({
        state: {
          lang: 'si',
          mode: 'practice',
          liteMode: lite,
          liteSuggested: true,
          sound: false,
          altitudeM: 0,
          installDismissed: true,
        },
        version: 1,
      }),
    );
  }, lite);
  const p = await ctx.newPage();
  const renderer = await p.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2');
    const e = gl?.getExtension('WEBGL_debug_renderer_info');
    return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown';
  });
  await p.goto(base + '/?debug=1');
  await p.getByTestId('open-lab').click();
  await p.getByTestId('start-exp26').click();
  await p.getByTestId('debug-panel').waitFor();
  await p.getByRole('button', { name: 'debug ▸', exact: true }).click();
  // worst case: everything placed (auto-filled up to heating), burner lit, heater boiling (steam)
  await p.getByTestId('debug-skip-heat').click();
  await p.getByRole('button', { name: 'burner', exact: true }).click();
  await p.getByRole('button', { name: '×30', exact: true }).click();
  await p.waitForTimeout(12000);
  if (throttle > 1) {
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  }
  const results = {};
  for (const view of ['overview', 'zoom steam']) {
    await p.getByRole('button', { name: view, exact: true }).click();
    await p.waitForTimeout(3000);
    const samples = [];
    for (let i = 0; i < 5; i++) {
      await p.waitForTimeout(1000);
      samples.push(await p.evaluate(() => window.__pgPerf));
    }
    const avg = (k) => samples.reduce((a, s) => a + s[k], 0) / samples.length;
    results[view] = {
      fps: avg('fps'),
      frameMs: avg('frameMs'),
      p95Ms: Math.max(...samples.map((s) => s.p95Ms)),
      calls: samples.at(-1).calls,
      triangles: samples.at(-1).triangles,
      dpr: samples.at(-1).dpr,
    };
  }
  await b.close();
  return { label, renderer, throttle, lite, results };
}

const runs = [
  { label: 'GPU, no throttle, full', args: GPU, throttle: 1, lite: false },
  { label: 'GPU, CPU 4×, full', args: GPU, throttle: 4, lite: false },
  { label: 'GPU, CPU 4×, lite', args: GPU, throttle: 4, lite: true },
  { label: 'SwiftShader (software GPU), CPU 4×, full', args: SOFT, throttle: 4, lite: false },
  { label: 'SwiftShader (software GPU), CPU 4×, lite', args: SOFT, throttle: 4, lite: true },
];
console.log('| setup | view | fps | mean frame ms | worst p95 ms | draw calls | triangles | DPR |');
console.log('| --- | --- | --- | --- | --- | --- | --- | --- |');
for (const r of runs) {
  const m = await measure(r);
  console.error('renderer:', m.label, '→', m.renderer);
  for (const [view, x] of Object.entries(m.results))
    console.log(
      `| ${m.label} | ${view} | ${x.fps.toFixed(0)} | ${x.frameMs.toFixed(1)} | ${x.p95Ms.toFixed(1)} | ${x.calls} | ${x.triangles} | ${x.dpr} |`,
    );
}
