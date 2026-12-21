/**
 * Experiment 26 demo video: the whole run as a student would do it, then the About screen.
 * Usage: pnpm build && pnpm preview, then
 *   node scripts/demo/exp26.mjs <out-dir> [base-url=http://localhost:4173]
 * and convert: scripts/video.sh <the printed .webm> <out.mp4>
 */
import { startRecording } from './lib.mjs';

const [out, base = 'http://localhost:4173'] = process.argv.slice(2);
if (!out) throw new Error('usage: node scripts/demo/exp26.mjs <out-dir> [base-url]');
const {
  p,
  finish,
  w,
  hideDebug,
  js,
  debugClick,
  skip,
  tryDo,
  stage,
  next,
  dbg,
  typeReading,
  weigh,
  swipe,
} = await startRecording(out);

await p.goto(`${base}/?debug=1&seed=5`);
await hideDebug();
await w(2500);
await p.getByRole('button', { name: /Settings/ }).click();
await w(2500);
await p.getByRole('button', { name: 'Back' }).click();
await w(800);
await p.getByTestId('open-lab').click();
await p.getByTestId('start-exp26').click();
await p.getByTestId('stage-panel').waitFor();
await hideDebug();
await w(3000);
// swipe the sheet up to see the whole list
await w(800);
for (;;) {
  const btn = p.locator('[data-testid^="place-"]');
  if ((await btn.count()) === 0) break;
  await btn.first().click();
  await w(1100);
}
await w(1500);
await next();
await tryDo('m1', () => weigh('m1'));
await next();
await tryDo('pour', async () => {
  await w(1500); // the lid is set aside
  await p.evaluate(() =>
    document
      .querySelector('[data-testid="pour"]')
      .scrollIntoView({ block: 'center', behavior: 'smooth' }),
  );
  await w(800);
  const bb = await p.getByTestId('pour').boundingBox();
  await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
  await p.mouse.down();
  for (let i = 0; i < 600; i++) {
    const cm = parseFloat((await p.getByTestId('water-level').innerText()).match(/[\d.]+/)[0]);
    if (cm <= 2.3) break;
    await w(50);
  }
  await p.mouse.up();
  console.log('level', await p.getByTestId('water-level').innerText());
  await w(1500);
  await p.getByTestId('weigh').click();
  await w(1500);
});
await tryDo('m2', () => weigh('m2'));
await next();
await tryDo('light', async () => {
  await p.getByTestId('light-burner').click();
});
await w(1500);
await tryDo('cut-heater', async () => {
  await p.getByTestId('cut-heater').click();
  await w(3500);
});
await tryDo('orbit', async () => {
  const box = await p.locator('.exp-canvas').boundingBox();
  const x = box.x + box.width * 0.5,
    y = box.y + box.height * 0.3;
  await p.mouse.move(x, y);
  await p.mouse.down();
  for (let i = 1; i <= 30; i++) {
    await p.mouse.move(x - i * 5, y + i * 1.2);
    await w(30);
  }
  for (let i = 1; i <= 30; i++) {
    await p.mouse.move(x - 150 + i * 9, y + 36 - i * 1.5);
    await w(30);
  }
  await p.mouse.up();
  await w(600);
  for (let i = 0; i < 6; i++) {
    await p.mouse.wheel(0, -120);
    await w(120);
  }
  await w(1200);
  await js('[data-testid="view-reset"]');
  await w(1200);
});
await tryDo('speed', async () => {
  await p.getByRole('button', { name: '×30', exact: true }).click();
});
// real heating readings, one each minute after boiling
await tryDo('heating', async () => {
  for (let n = 0; n < 2; n++) {
    await p.getByTestId('read-thermo').waitFor({ timeout: 120000 });
    await w(600);
    if (n === 0) {
      await p.locator('.thermo-look button').first().click();
      await w(2500);
      await p.locator('.thermo-look button').first().click();
      await w(600);
    }
    const v = (await dbg(/steam=([\d.]+)/)).toFixed(1);
    console.log('heating', n + 1, v);
    await typeReading(v);
    if (n < 1) {
      await p
        .getByRole('button', { name: '×30', exact: true })
        .click()
        .catch(() => {});
    }
  }
});
// the rest until two readings are equal (same as a student waiting longer)
await debugClick('debug-autofill');
await w(2500);
await tryDo('next-heat', next);
// step 5: θR, lid off (both cross-sections on), stopwatch, release the sample
await tryDo('thetaR', async () => {
  await w(1500);
  const th = (await dbg(/θ=\s*([\d.]+)/)).toFixed(1);
  console.log('thetaR', th);
  await typeReading(th);
});
await tryDo('lid-off', async () => {
  await p.getByTestId('lid-off').click();
  await w(4000);
});
await tryDo('release', async () => {
  await p.evaluate(() =>
    document.querySelector('[data-testid="start-stopwatch"]').scrollIntoView({ block: 'center' }),
  );
  await w(400);
  await p.getByTestId('start-stopwatch').click();
  await w(800);
  await p.evaluate(() =>
    document.querySelector('[data-testid="hold-stopper"]').scrollIntoView({ block: 'center' }),
  );
  const hb = await p.getByTestId('hold-stopper').boundingBox();
  await p.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
  await p.mouse.down();
  await w(1700);
  await p.mouse.up();
  await w(4500);
});
await tryDo('next-transfer', next);
await tryDo('lid', async () => {
  await p.getByTestId('lid-on').click();
  await w(600);
});
await tryDo('stir', async () => {
  await w(1500);
  const bb = await p.getByTestId('stir').boundingBox();
  await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
  await p.mouse.down();
  await w(3000);
  await p.mouse.up();
  await w(1200);
  await p.getByTestId('cut-calorimeter').click();
  await w(2500);
});
await w(600);
await skip('m3');
await w(1500);
console.log('stage', await stage());
await tryDo('m3', () => weigh('m3'));
await tryDo('next-m3', next);
await debugClick('debug-autofill');
await w(3000);
await tryDo('next-graph', next);
await w(1500);
await skip('viva');
await w(1500);
await tryDo('viva', async () => {
  await w(1000);
  await swipe(-300);
  await w(1200); // expand the sheet to read the questions
  for (let q = 0; q < 5; q++) {
    await p.getByTestId('viva-question').waitFor({ timeout: 5000 });
    await w(2600);
    await p.getByTestId(`viva-opt-${q % 2}`).click();
    await w(3200);
    if (await p.getByTestId('viva-next').count()) await p.getByTestId('viva-next').click();
    else break;
  }
  await w(1500);
});
await skip('results');
await w(3500);
for (const top of [600, 900]) {
  await p.evaluate(
    (t) =>
      document
        .querySelector('.results-screen, [data-testid="results"]')
        ?.scrollBy({ top: t, behavior: 'smooth' }),
    top,
  );
  await w(2500);
}
await tryDo('about', async () => {
  await p.getByRole('button', { name: /Home/ }).click();
  await w(2500);
  await p.getByTestId('nav-about').click();
  await w(5000);
});
await finish();
