// Dev helper: screenshots of the 3D scene via the ?debug=1 panel.
// node scripts/scene-shots.mjs <baseUrl> <outDir> [width height] [steps...]
// A step is "click:<button text>", "tid:<test id>", "wait:<ms>" or "shot:<name>".
// EXP=<id> picks the experiment (default exp26).
import { chromium } from '@playwright/test';
const [base, out, w = '412', h = '860', ...steps] = process.argv.slice(2);
const b = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const p = await (
  await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 })
).newPage();
p.on('console', (m) => m.type() === 'error' && console.log('console error:', m.text()));
p.on('pageerror', (e) => console.log('page error:', e.message));
await p.goto(base + '/?debug=1');
await p.getByTestId('open-lab').click();
await p.getByTestId('start-' + (process.env.EXP ?? 'exp26')).click();
await p.getByTestId('debug-panel').waitFor();
await p.waitForTimeout(2500);
for (const s of steps) {
  const [k, v] = [s.slice(0, s.indexOf(':')), s.slice(s.indexOf(':') + 1)];
  if (k === 'click') await p.getByRole('button', { name: v, exact: true }).click();
  if (k === 'tid') await p.getByTestId(v).click();
  if (k === 'wait') await p.waitForTimeout(+v);
  if (k === 'shot') await p.screenshot({ path: `${out}/${v}.png` });
}
await b.close();
