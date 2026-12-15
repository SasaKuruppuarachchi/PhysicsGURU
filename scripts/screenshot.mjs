// Dev helper: node scripts/screenshot.mjs <url> <out.png> [width height]
import { chromium, devices } from '@playwright/test';
const [url, out, w, h] = process.argv.slice(2);
const b = await chromium.launch();
const ctx = await b.newContext(
  w ? { viewport: { width: +w, height: +h }, deviceScaleFactor: 1 } : devices['Pixel 5'],
);
const p = await ctx.newPage();
p.on('console', (m) => {
  if (m.type() === 'error') console.log('console error:', m.text());
});
await p.goto(url);
await p.waitForTimeout(1500);
await p.screenshot({ path: out });
await b.close();
