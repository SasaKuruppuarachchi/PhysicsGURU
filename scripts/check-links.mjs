// Do the links of the "Still curious?" pages (D94) still open? Run it now and then, with internet:
//   node scripts/check-links.mjs
// A YouTube page answers 200 even for a video that is gone, so those are asked by their title.
import { readdirSync, readFileSync, existsSync } from 'node:fs';

const root = new URL('../src/experiments/', import.meta.url);
const urls = readdirSync(root)
  .flatMap((d) => ['index', 'i', 'ii'].map((f) => new URL(`${d}/curious/${f}.tsx`, root)))
  .filter((f) => existsSync(f))
  .flatMap((f) =>
    [...readFileSync(f, 'utf8').matchAll(/url:\s*'(https:[^']+)'/g)].map((m) => m[1]),
  );

const headers = { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) link check' };
let bad = 0;
for (const url of urls) {
  const video = /youtube\.com\/watch|youtu\.be\//.test(url);
  const ask = video
    ? `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`
    : url;
  let say;
  try {
    const r = await fetch(ask, { headers, signal: AbortSignal.timeout(30_000) });
    if (!r.ok) bad++;
    say = r.ok ? (video ? `ok: ${(await r.json()).title}` : 'ok') : `FAILED ${r.status}`;
  } catch (e) {
    bad++;
    say = `FAILED ${e.message}`;
  }
  console.log(say, url);
}
console.log(`${urls.length} links, ${bad} to look at`);
process.exitCode = bad ? 1 : 0;
