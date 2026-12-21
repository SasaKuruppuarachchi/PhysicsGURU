// Dev helper for theory intros (D72): a film strip, and a check of the floating words.
//   node scripts/theory-film.mjs <expId> <outDir> [WxH] [t1,t2,... | check]
// Runs against a dev server (U=http://localhost:4315). Without times: 10 frames over the film,
// joined to <outDir>/<expId>-<WxH>.png (needs python3 with Pillow), frames beside it.
// "check": every 0.1 s, at 412x860, 360x640 and 760x380, reports labels that overlap each other
// or a button, leave the screen, or are smaller than 15 px, and the draw calls. LANG_=en for English.
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const [id, out, size = '412x860', what = ''] = process.argv.slice(2);
const base = process.env.U ?? 'http://localhost:4315';
mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
async function open(w, h) {
  const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage();
  p.on('pageerror', (e) => console.log('page error:', e.message));
  p.on('console', (m) => m.type() === 'error' && console.log('console:', m.text().slice(0, 300)));
  if (process.env.LANG_)
    await p.addInitScript(
      (lang) =>
        localStorage.setItem('pg.settings', JSON.stringify({ state: { lang }, version: 2 })),
      process.env.LANG_,
    );
  await p.goto(`${base}/?debug=1&theory=1&seed=7`);
  await p.getByTestId('open-lab').click();
  await p.getByTestId('start-' + id).click();
  await p.waitForFunction(() => window.__theory?.ready(), null, { timeout: 60000 });
  await p.addStyleTag({ content: '.debug-panel{display:none!important}' });
  await p.evaluate(() => window.__theory.pause());
  return p;
}
if (what === 'check') {
  let bad = 0;
  for (const [w, h] of [
    [412, 860],
    [360, 640],
    [760, 380],
  ]) {
    const p = await open(w, h);
    const r = await p.evaluate(async () => {
      const T = window.__theory;
      const frame = () => new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)));
      const seen = new Map();
      let calls = 0;
      const add = (k, t) => seen.set(k, [...(seen.get(k) ?? []), t]);
      const box = (e) => {
        const q = e.getBoundingClientRect();
        // the soft halo and the line height are not the letters
        const m = q.height * 0.1;
        return { l: q.left + 2, r: q.right - 2, t: q.top + m, b: q.bottom - m };
      };
      const hit = (x, y) => x.l < y.r && y.l < x.r && x.t < y.b && y.t < x.b;
      for (let t = 0; t <= T.duration + 0.001; t += 0.1) {
        T.seek(t);
        await frame();
        calls = Math.max(calls, T.calls());
        const on = [...document.querySelectorAll('.theory .fl')]
          .filter((e) => e.style.visibility === 'visible' && Number(e.style.opacity) > 0.5)
          .map((e) => ({ id: e.dataset.label, b: box(e), px: smallest(e) }));
        const fixed = [...document.querySelectorAll('.theory-buttons button, .fb-open')].map(
          (e) => ({
            id: e.dataset.testid,
            b: box(e),
          }),
        );
        const at = Number(t.toFixed(1));
        on.forEach((x, i) => {
          for (const y of [...on.slice(i + 1), ...fixed])
            if (hit(x.b, y.b)) add(`overlap ${x.id} / ${y.id}`, at);
          if (x.b.l < -1 || x.b.r > innerWidth + 1 || x.b.t < 0 || x.b.b > innerHeight)
            add(`off screen ${x.id}`, at);
          if (x.px < 15) add(`small text ${x.id} ${x.px.toFixed(0)} px`, 0);
        });
      }
      function smallest(e) {
        let m = 99;
        for (const n of [e, ...e.querySelectorAll('*')])
          if (
            n.tagName !== 'SUB' &&
            [...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())
          )
            m = Math.min(m, parseFloat(getComputedStyle(n).fontSize));
        return m;
      }
      return { calls, seen: [...seen].map(([k, v]) => `${k}  at ${v[0]}…${v.at(-1)} s`) };
    });
    console.log(`${w}x${h}: ${r.calls} draw calls at most, ${r.seen.length} faults`);
    for (const s of r.seen) console.log('   ' + s);
    bad += r.seen.length;
    await p.close();
  }
  await b.close();
  process.exit(bad ? 1 : 0);
}
const [w, h] = size.split('x').map(Number);
const p = await open(w, h);
const D = await p.evaluate(() => window.__theory.duration);
const times = what
  ? what.split(',')
  : Array.from({ length: 10 }, (_, i) => ((D * i) / 9).toFixed(1));
const files = [];
for (const t of times) {
  await p.evaluate((x) => window.__theory.seek(x), Number(t));
  await p.waitForTimeout(350);
  const f = `${out}/${id}-${size}-${t}.png`;
  await p.screenshot({ path: f });
  files.push(f);
}
await b.close();
const strip = `${out}/${id}-${size}.png`;
execFileSync('python3', [
  '-c',
  `import sys
from PIL import Image
im=[Image.open(x).convert('RGB') for x in sys.argv[2:]]
s=Image.new('RGB',(sum(i.width for i in im)+6*(len(im)-1),im[0].height),'red'); x=0
for i in im: s.paste(i,(x,0)); x+=i.width+6
k=min(1,2000/s.width); s.resize((int(s.width*k),int(s.height*k)),Image.LANCZOS).save(sys.argv[1])`,
  strip,
  ...files,
]);
console.log(`duration ${D} s; frames at ${times.join(' ')} -> ${strip}`);
