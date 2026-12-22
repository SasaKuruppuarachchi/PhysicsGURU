/**
 * A video with sound of practical 26 and its two films (D83), to judge the effect sounds.
 * Playwright records no sound, so the page writes down what it plays (`window.__sounds`) and the
 * same waveforms (src/sound/synth.ts) are mixed here at those times; a coloured flash at the start
 * ties the two clocks together.
 *   pnpm build && pnpm preview, then
 *   node scripts/sound-video.mjs <out-dir> [base-url=http://localhost:4173] [tour]
 * `tour`: instead, the cross-section of 26 with the boiling, then the short films of six practicals.
 * Needs GStreamer (vp9/vp8dec, x264enc, avenc_aac, mp4mux). Prints the .mp4.
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { startRecording } from './demo/lib.mjs';
import { RATE, samplesOf } from '../src/sound/synth.ts';

const [out, base = 'http://localhost:4173', what = 'exp26'] = process.argv.slice(2);
if (!out) throw new Error('usage: node scripts/sound-video.mjs <out-dir> [base-url]');
const { p, finish, w, hideDebug, debugClick, tryDo, next, weigh, js, dbg, typeReading, skip } =
  await startRecording(out);
await p.addInitScript(() => {
  window.__sounds = [];
  localStorage.setItem(
    'pg.settings',
    JSON.stringify({ state: { sound: true, liteSuggested: true, lang: 'sien' }, version: 2 }),
  );
});

// ---- what is shown ----
await p.goto(`${base}/?debug=1&theory=1&seed=5`);
await hideDebug();
await p.getByTestId('open-lab').waitFor();
await w(500);
const flash = await p.evaluate(
  () =>
    new Promise((done) => {
      const d = document.createElement('div');
      d.style.cssText = 'position:fixed;inset:0;z-index:999;background:#ff00ff';
      document.body.append(d);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const at = performance.now();
          setTimeout(() => (d.remove(), done(at)), 500);
        }),
      );
    }),
);
await w(800);
async function tour() {
  // weighing (quiet riders), then the boiling behind the wall and in the cross-section
  await p.getByTestId('open-lab').click();
  await w(600);
  await p.getByTestId('start-exp26').click();
  await p.getByTestId('theory-skip').click({ timeout: 60_000 });
  await p.getByTestId('stage-panel').waitFor({ timeout: 60_000 });
  await skip('m1');
  await tryDo('weigh', () => weigh('m1'));
  await skip('heat');
  await w(800);
  await p.getByTestId('light-burner').click();
  await w(1500);
  await p.getByRole('button', { name: '×30', exact: true }).click();
  await p.waitForFunction(
    () => window.__sounds.some((e) => e.bed === 'boil' && e.level > 0),
    null,
    { timeout: 120_000 },
  );
  await w(3500);
  for (let i = 0; i < 3; i++) {
    await p.getByTestId('cut-heater').click();
    await w(3500);
  }
  await p.getByTestId('leave').click();
  await p.locator('.confirm .btn.primary').click({ timeout: 4000 });
  await w(900);
  // each short film to its end
  for (const id of ['exp28', 'exp29', 'exp34', 'exp33', 'exp21i', 'exp27'])
    await tryDo(id, async () => {
      await p.getByTestId('start-' + id).scrollIntoViewIfNeeded();
      await w(500);
      await p.getByTestId('start-' + id).click();
      await p.getByTestId('stage-panel').waitFor({ timeout: 120_000 });
      await w(1500);
      await p.getByTestId('leave').click();
      await p.getByTestId('lab-list').waitFor();
      await w(500);
    });
}

async function whole() {
  await p.getByTestId('open-lab').click();
  await w(900);
  await p.getByTestId('start-exp26').click();
  await tryDo('short film', async () => {
    await p.getByTestId('guess-2').click({ timeout: 90_000 });
    await p.getByTestId('stage-panel').waitFor({ timeout: 90_000 });
  });
  await hideDebug();
  await w(2200);
  for (;;) {
    const btn = p.locator('[data-testid^="place-"]');
    if ((await btn.count()) === 0) break;
    await btn.first().click();
    await w(900);
  }
  await w(600);
  await next();
  await tryDo('m1', () => weigh('m1'));
  await next();
  await tryDo('pour', async () => {
    await w(1200);
    await p.evaluate(() =>
      document.querySelector('[data-testid="pour"]').scrollIntoView({ block: 'center' }),
    );
    await w(500);
    const bb = await p.getByTestId('pour').boundingBox();
    await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
    await p.mouse.down();
    for (let i = 0; i < 400; i++) {
      const cm = parseFloat((await p.getByTestId('water-level').innerText()).match(/[\d.]+/)[0]);
      if (cm <= 2.3) break;
      await w(50);
    }
    await p.mouse.up();
    await w(900);
    await p.getByTestId('weigh').click();
    await w(1200);
  });
  await tryDo('m2', () => weigh('m2'));
  await tryDo('to heat', next);
  await tryDo('burner', async () => {
    await p.getByTestId('light-burner').click();
    await w(2500);
    await p.getByTestId('cut-heater').click();
    await w(1500);
    await p.getByRole('button', { name: '×30', exact: true }).click();
    await p.getByTestId('read-thermo').waitFor({ timeout: 120_000 });
    await w(1500);
  });
  // the other readings of the heating step, as after a longer wait
  const ready = () => p.getByTestId('next-stage').isEnabled();
  for (let i = 0; i < 5 && !(await ready()); i++) {
    await debugClick('debug-autofill');
    await w(1500);
  }
  if (await ready()) await tryDo('to transfer', next);
  else await skip('transfer');
  await tryDo('transfer', async () => {
    await w(800);
    await typeReading((await dbg(/θ=\s*([\d.]+)/)).toFixed(1));
    const lid = p.getByTestId('lid-off');
    if (await lid.count()) await lid.click();
    await w(1500);
    await js('[data-testid="start-stopwatch"]');
    await w(1200);
    await p.evaluate(() =>
      document.querySelector('[data-testid="hold-stopper"]').scrollIntoView({ block: 'center' }),
    );
    const hb = await p.getByTestId('hold-stopper').boundingBox();
    await p.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
    await p.mouse.down();
    await w(1800);
    await p.mouse.up();
    await w(3000);
  });
  await tryDo('to mix', next);
  await tryDo('stir', async () => {
    await p.getByTestId('lid-on').click({ timeout: 4000 });
    await w(900);
    const bb = await p.getByTestId('stir').boundingBox();
    await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
    await p.mouse.down();
    await w(3500);
    await p.mouse.up();
    await w(1200);
  });
  // the longer film: its first two parts, opened from the home screen
  await tryDo('long film', async () => {
    await p.getByTestId('leave').click();
    await p.locator('.confirm .btn.primary').click({ timeout: 4000 });
    await p.getByTestId('lab-back').click();
    await w(700);
    await p.getByTestId('open-studies').click();
    await w(900);
    await p.getByTestId('study-exp26').click();
    await p.waitForFunction(() => window.__study?.ready(), null, { timeout: 60_000 });
    for (let part = 1; part <= 2; part++) {
      await p.getByRole('button', { name: /Next part/ }).waitFor({ timeout: 90_000 });
      await p.waitForFunction(
        () => document.querySelector('[data-testid="study-play"]')?.textContent.includes('↺'),
        null,
        { timeout: 90_000 },
      );
      await w(900);
      const a = p.getByTestId('study-answer-1');
      if (await a.count()) {
        await w(1500);
        await a.click();
        await w(3500);
      }
      if (part < 2) await p.getByTestId('study-next').click();
    }
  });
}

await (what === 'tour' ? tour() : whole());
await w(500);
const { events, end } = await p.evaluate(() => ({
  events: window.__sounds,
  end: performance.now(),
}));
const webm = await finish();

// ---- its sound ----
/** first frame of the flash in the video, s */
function flashAt(file) {
  const raw = execFileSync(
    'gst-launch-1.0',
    [
      '-q',
      'filesrc',
      `location=${file}`,
      '!',
      'matroskademux',
      '!',
      'decodebin',
      '!',
      'videorate',
      '!',
      'videoscale',
      '!',
      'videoconvert',
      '!',
      'video/x-raw,format=RGB,width=16,height=16,framerate=50/1',
      '!',
      'fdsink',
      'fd=1',
    ],
    { maxBuffer: 1 << 30 },
  );
  const size = 16 * 16 * 3;
  for (let i = 0; (i + 1) * size <= raw.length; i++) {
    const k = i * size + (4 * 16 + 4) * 3; // inside the page's quarter of the picture
    if (raw[k] > 200 && raw[k + 1] < 80 && raw[k + 2] > 200) return i / 50;
  }
  throw new Error('no flash in the video');
}
const v0 = flashAt(webm);
const at = (ms) => (ms - flash) / 1000 + v0;
const total = at(end) + 0.5;
const mix = new Float32Array(Math.ceil(total * RATE));
const add = (x, t, level) => {
  const o = Math.round(t * RATE);
  for (let i = 0; i < x.length; i++)
    if (o + i >= 0 && o + i < mix.length) mix[o + i] += x[i] * level;
};
// a closed wall, as src/sound/player.ts has it: a low-pass (two poles) and less loudness
const cutoff = (clear) => 380 * (11000 / 380) ** clear;
const loudness = (clear) => 0.45 + 0.55 * clear;
const pole = (clear) => 1 - Math.exp((-2 * Math.PI * cutoff(clear)) / RATE);
function dull(x, clear) {
  if (clear >= 1) return x;
  const k = pole(clear);
  let a = 0;
  let b = 0;
  return x.map((s) => {
    a += k * (s - a);
    return (b += k * (a - b));
  });
}
// the older cues, as src/ui/sound.ts plays them
const CUES = {
  tap: [[880, 0, 0.04]],
  ok: [
    [660, 0, 0.09],
    [990, 0.08, 0.14],
  ],
  warn: [
    [330, 0, 0.12],
    [247, 0.11, 0.18],
  ],
  stage: [
    [523, 0, 0.1],
    [784, 0.09, 0.18],
  ],
};
for (const e of events) {
  if (e.hit) add(dull(samplesOf(e.hit), e.clear), at(e.ms), e.level * loudness(e.clear) * 0.9);
  for (const [f, s, d] of CUES[e.cue] ?? []) {
    const x = Float32Array.from({ length: Math.round(d * RATE) }, (_, i) => {
      const t = i / RATE;
      return (
        0.08 * Math.min(1, t / 0.015) * Math.exp((-6.7 * t) / d) * Math.sin(2 * Math.PI * f * t)
      );
    });
    add(x, at(e.ms) + s, 1);
  }
}
for (const name of new Set(events.filter((e) => e.bed).map((e) => e.bed))) {
  const x = samplesOf(name);
  const steps = events
    .filter((e) => e.bed === name)
    .map((e) => ({
      t: at(e.ms),
      v: e.level,
      c: e.clear ?? 1,
    }));
  let g = 0;
  let open = steps[0].c;
  let a = 0;
  let b = 0;
  let k = -1;
  let n = 0;
  for (let i = 0; i < mix.length; i++) {
    while (k + 1 < steps.length && steps[k + 1].t <= i / RATE) k++;
    const slow = 1 - Math.exp(-1 / (0.12 * RATE));
    if (k >= 0) open += (steps[k].c - open) * slow;
    const want = k < 0 ? 0 : steps[k].v * loudness(steps[k].c);
    g += (want - g) * slow;
    if (g > 1e-4) {
      let s = x[n++ % x.length];
      if (open < 0.995) {
        const p1 = pole(open);
        a += p1 * (s - a);
        s = b += p1 * (a - b);
      }
      mix[i] += s * g * 0.9;
    }
  }
}
const wav = Buffer.alloc(44 + mix.length * 2);
wav.write('RIFF', 0);
wav.writeUInt32LE(36 + mix.length * 2, 4);
wav.write('WAVEfmt ', 8);
wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20);
wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(RATE, 24);
wav.writeUInt32LE(RATE * 2, 28);
wav.writeUInt16LE(2, 32);
wav.writeUInt16LE(16, 34);
wav.write('data', 36);
wav.writeUInt32LE(mix.length * 2, 40);
let peak = 0;
mix.forEach((s, i) => {
  peak = Math.max(peak, Math.abs(s));
  wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32767), 44 + i * 2);
});
const wavFile = join(out, `${what}-sound.wav`);
writeFileSync(wavFile, wav);
writeFileSync(
  join(out, `${what}-sound.json`),
  JSON.stringify(events.map((e) => ({ ...e, t: +at(e.ms).toFixed(2) }))),
);
const mp4 = join(out, `${what}-sound.mp4`);
execFileSync('gst-launch-1.0', [
  '-q',
  'mp4mux',
  'name=m',
  'faststart=true',
  '!',
  'filesink',
  `location=${mp4}`,
  'filesrc',
  `location=${webm}`,
  '!',
  'matroskademux',
  '!',
  'decodebin',
  '!',
  'videorate',
  '!',
  'video/x-raw,framerate=25/1',
  '!',
  'videocrop',
  'right=390',
  'bottom=844',
  '!',
  'videoscale',
  'method=lanczos',
  '!',
  'video/x-raw,width=780,height=1688',
  '!',
  'videoconvert',
  '!',
  'video/x-raw,format=I420',
  '!',
  'x264enc',
  'speed-preset=medium',
  'bitrate=640',
  'key-int-max=50',
  '!',
  'video/x-h264,profile=main',
  '!',
  'queue',
  '!',
  'm.',
  'filesrc',
  `location=${wavFile}`,
  '!',
  'wavparse',
  '!',
  'audioconvert',
  '!',
  'audioresample',
  '!',
  'audio/x-raw,rate=44100,channels=1',
  '!',
  'avenc_aac',
  'bitrate=96000',
  '!',
  'queue',
  '!',
  'm.',
]);
console.log(
  `${mp4}  ${total.toFixed(0)} s, ${events.filter((e) => e.hit).length} sounds, peak ${peak.toFixed(2)}, flash at ${v0} s`,
);
