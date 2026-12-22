// Dev helper for the detailed theory animations (D78): stills, and a check of words and panel.
//   node scripts/study-film.mjs <practical id> <outDir> [WxH] [check | s1,s2,…]
// Runs against a dev server (U=http://localhost:4315). Without steps: the end of every step, joined
// to <outDir>/<id>-<WxH>.png (needs python3 with Pillow). Steps count from 1 over the whole lesson.
// "check": at 412x860, 360x640 and 760x380, at the start, middle and end of every step and in every
// question, reports words that overlap each other, the bar or the panel, leave the screen or are
// smaller than 15 px, panels that must scroll, small buttons, and the draw calls. LANG_=en for English, FONT_=20 for the largest text.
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
  await p.addInitScript(
    (state) => localStorage.setItem('pg.settings', JSON.stringify({ state, version: 2 })),
    { lang: process.env.LANG_ ?? 'sien', fontPx: Number(process.env.FONT_ ?? 15) },
  );
  await p.goto(`${base}/`);
  await p.getByTestId('open-studies').click();
  await p.getByTestId('study-' + id).click();
  await p.waitForFunction(() => window.__study?.ready(), null, { timeout: 60000 });
  return p;
}
const wait = (p) =>
  p.evaluate(() => new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f))));

if (what === 'check') {
  let bad = 0;
  for (const [w, h] of [
    [412, 860],
    [360, 640],
    [760, 380],
  ]) {
    const p = await open(w, h);
    const ends = await p.evaluate(() => window.__study.ends);
    const seen = new Map();
    let calls = 0;
    const look = async (where) => {
      const r = await p.evaluate(() => {
        const faults = [];
        const box = (e) => {
          const q = e.getBoundingClientRect();
          const m = q.height * 0.1;
          return { l: q.left + 2, r: q.right - 2, t: q.top + m, b: q.bottom - m };
        };
        const hit = (x, y) => x.l < y.r && y.l < x.r && x.t < y.b && y.t < x.b;
        const smallest = (e) => {
          let m = 99;
          for (const n of [e, ...e.querySelectorAll('*')])
            if (
              n.tagName !== 'SUB' &&
              !n.closest('[aria-hidden]') &&
              [...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())
            )
              m = Math.min(m, parseFloat(getComputedStyle(n).fontSize));
          return m;
        };
        const on = [...document.querySelectorAll('.study .fl')]
          .filter((e) => e.style.visibility === 'visible' && Number(e.style.opacity) > 0.5)
          .map((e) => ({ id: e.dataset.label, b: box(e), px: smallest(e) }));
        const fixed = [
          ...document.querySelectorAll('.study-bar button, .study-bar h2, .study-panel'),
        ]
          .concat([...document.querySelectorAll('.fb-open')])
          .map((e) => ({ id: e.dataset.testid ?? e.className, b: box(e) }));
        on.forEach((x, i) => {
          for (const y of [...on.slice(i + 1), ...fixed])
            if (hit(x.b, y.b)) faults.push(`overlap ${x.id} / ${y.id}`);
          if (x.b.l < -1 || x.b.r > innerWidth + 1 || x.b.t < 0 || x.b.b > innerHeight)
            faults.push(`off screen ${x.id}`);
          if (x.px < 15) faults.push(`small text ${x.id} ${x.px} px`);
        });
        const text = document.querySelector('.study-text');
        if (text.scrollHeight > text.clientHeight + 1 || text.scrollWidth > text.clientWidth + 1)
          faults.push(`panel scrolls by ${text.scrollHeight - text.clientHeight} px`);
        if (document.querySelector('.study-bar h2').offsetHeight > 48) faults.push('long title');
        if (smallest(document.querySelector('.study-panel')) < 15)
          faults.push('small text in panel');
        for (const e of document.querySelectorAll('.study button')) {
          const q = e.getBoundingClientRect();
          if (q.width < 44 || q.height < 44) faults.push(`small button ${e.dataset.testid}`);
        }
        return { calls: window.__study.calls(), faults };
      });
      calls = Math.max(calls, r.calls);
      for (const f of r.faults) seen.set(f, [...(seen.get(f) ?? []), where]);
    };
    let at = 0;
    for (const [i, end] of ends.entries()) {
      for (const T of [at + 0.7, (at + end) / 2, end - 0.45]) {
        await p.evaluate((x) => window.__study.seek(x), T);
        await wait(p);
        await look(`step ${i + 1}`);
      }
      // let a part run to its end: the question, then the answer
      const asks = await p.evaluate((T) => window.__study.finish(T), end - 0.002);
      if (asks) {
        await p.getByTestId('study-answer-1').waitFor();
        await wait(p);
        await look(`question after ${i + 1}`);
        await p.getByTestId('study-answer-1').click();
        await wait(p);
        await look(`answer after ${i + 1}`);
      }
      at = end;
    }
    console.log(`${id} ${w}x${h}: ${calls} draw calls at most, ${seen.size} faults`);
    for (const [f, where] of seen) console.log(`   ${f}: ${[...new Set(where)].join(', ')}`);
    bad += seen.size;
    await p.close();
  }
  await b.close();
  process.exit(bad ? 1 : 0);
}
const [w, h] = size.split('x').map(Number);
const p = await open(w, h);
const { ends, duration } = await p.evaluate(() => ({
  ends: window.__study.ends,
  duration: window.__study.duration,
}));
const steps = what ? what.split(',').map(Number) : ends.map((_, i) => i + 1);
const files = [];
for (const n of steps) {
  await p.evaluate((x) => window.__study.seek(x), ends[n - 1] - 0.45);
  await p.waitForTimeout(300);
  const f = `${out}/${id}-${size}-${n}.png`;
  await p.screenshot({ path: f });
  files.push(f);
}
await b.close();
const sheet = `${out}/${id}-${size}.png`;
execFileSync('python3', [
  '-c',
  `import sys
from PIL import Image
im=[Image.open(x).convert('RGB') for x in sys.argv[2:]]
n=max(1,min(len(im),2400//im[0].width)); W,H=im[0].width+6,im[0].height+6
s=Image.new('RGB',(W*n,H*(-(-len(im)//n))),'red')
for i,x in enumerate(im): s.paste(x,(W*(i%n),H*(i//n)))
k=min(1,2000/max(s.size)); s.resize((int(s.width*k),int(s.height*k)),Image.LANCZOS).save(sys.argv[1])`,
  sheet,
  ...files,
]);
console.log(`${id}: ${(duration / 60).toFixed(1)} min, ${ends.length} steps -> ${sheet}`);
