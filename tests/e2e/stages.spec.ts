import { expect, test, type Page } from '@playwright/test';
import { skipTheory } from './helpers';

async function openExp(page: Page, query = '') {
  await page.goto('/' + query);
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp26').click();
  await skipTheory(page);
  await expect(page.getByTestId('stage-panel')).toBeVisible({ timeout: 20_000 });
}

test('setup by hand; leaving out the screen asks first and is recorded', async ({ page }) => {
  await openExp(page, '?debug=1&seed=7');
  const panel = page.getByTestId('stage-panel');
  await expect(panel).toHaveAttribute('data-stage', 'setup');
  await expect(page.getByTestId('next-stage')).toBeDisabled();

  // Place everything except the asbestos screen, in list order.
  for (;;) {
    const buttons = page.locator('[data-testid^="place-"]:not([data-testid="place-screen"])');
    if ((await buttons.count()) === 0) break;
    await buttons.first().click();
  }
  await expect(page.getByTestId('next-stage')).toBeEnabled();
  await page.getByTestId('next-stage').click();
  await expect(page.getByTestId('confirm')).toBeVisible();
  await page.getByTestId('confirm-yes').click();
  await expect(panel).toHaveAttribute('data-stage', 'm1');

  await page.getByRole('button', { name: 'debug ▸' }).click();
  await expect(page.getByTestId('debug-panel')).toContainText('missing_screen');
});

test('taps on empty parts of the bench place nothing', async ({ page }) => {
  await openExp(page, '?seed=7');
  const places = page.locator('[data-testid^="place-"]');
  await expect(places).toHaveCount(6);
  await page.waitForTimeout(2500); // let the scene render its first frames so taps reach it
  const box = (await page.locator('.exp-canvas').boundingBox())!;
  // The front edge of the bench and the bench top beside the tray (no apparatus there).
  for (const [fx, fy] of [
    [0.5, 0.53],
    [0.1, 0.475],
    [0.97, 0.44],
  ])
    await page.mouse.click(box.x + fx * box.width, box.y + fy * box.height);
  await page.waitForTimeout(300);
  await expect(places).toHaveCount(6);
  await expect(page.getByTestId('stage-panel')).not.toContainText('⚠');
});

test('the calorimeter can be dragged onto its tripod with a mouse', async ({ page }) => {
  await openExp(page, '?seed=7');
  await page.getByTestId('place-calTripod').click();
  await page.waitForTimeout(2500); // let the scene render and the tripod settle
  const box = (await page.locator('.exp-canvas').boundingBox())!;
  const at = (fx: number, fy: number) => [box.x + fx * box.width, box.y + fy * box.height] as const;
  // From the calorimeter in the tray to the small tripod (a drag, not a tap: the camera
  // must not orbit while the item is held).
  const [x0, y0] = at(0.888, 0.4);
  const [x1, y1] = at(0.53, 0.3);
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  for (let i = 1; i <= 15; i++)
    await page.mouse.move(x0 + ((x1 - x0) * i) / 15, y0 + ((y1 - y0) * i) / 15);
  await page.mouse.up();
  await expect(page.getByTestId('place-calorimeter')).toHaveCount(0);
});

test('auto-filled run: results, saved to history, JSON export', async ({ page }) => {
  await openExp(page, '?debug=1&seed=11');
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await page.getByTestId('debug-skip-results').click();
  await page.getByRole('button', { name: 'debug ▾' }).click();
  await expect(page.getByTestId('results')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('results-S')).toContainText(/S = \d+ ± \d+/);
  await expect(page.getByTestId('results-saved')).not.toBeEmpty();
  await expect(page.getByTestId('results-mistakes')).toHaveCount(0);

  const download = page.waitForEvent('download');
  await page.getByTestId('export').click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^physicsguru-results-\d{4}-\d{2}-\d{2}\.json$/);
  const json = JSON.parse(
    await new Promise<string>((res, rej) => {
      let buf = '';
      void file.createReadStream().then((s) => {
        s.on('data', (c) => (buf += c));
        s.on('end', () => res(buf));
        s.on('error', rej);
      });
    }),
  );
  expect(json.format).toBe('physicsguru-attempts');
  expect(json.attempts[0].seed).toBe(11);
  expect(json.attempts[0].mistakes).toEqual([]);

  // History lists the saved attempt (IndexedDB), also after a reload.
  await page.goto('/');
  await page.getByTestId('nav-history').click();
  await expect(page.getByTestId('history-item')).toHaveCount(1);
});

test('graph stage by tapping: θ₁, cooling line, θm', async ({ page }) => {
  await openExp(page, '?debug=1&seed=11');
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await page.getByTestId('debug-skip-graph').click();
  await page.getByRole('button', { name: 'debug ▾' }).click();
  await expect(page.getByTestId('graph')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('graph-step')).toHaveAttribute('data-step', 'graph.stepMax');

  // Tap the triangle-to-be: find the highest point from the drawn circles.
  const pts = await page.locator('[data-testid="graph"] circle').evaluateAll((els) =>
    els.map((e) => {
      const r = e.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    }),
  );
  const top = pts.reduce((a, b) => (b.y < a.y ? b : a));
  await page.mouse.click(top.x, top.y);
  await expect(page.locator('[data-mark="max"]')).toHaveCount(1);
  // Two late points on the cooling part (the last two drawn).
  for (const p of pts.slice(-2)) await page.mouse.click(p.x, p.y);
  await expect(page.locator('[data-mark="line"]')).toHaveCount(2);
  await expect(page.getByTestId('fit-line')).toBeVisible();
  await expect(page.getByTestId('graph-step')).toHaveAttribute('data-step', 'graph.stepThetaM');
});

test('step 3 (practice): no marker ring; the level turns red when too full; says to weigh', async ({
  page,
}) => {
  await openExp(page, '?debug=1&seed=7');
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await page.getByTestId('debug-skip-m2').click();
  await page.getByRole('button', { name: 'debug ▾' }).click();
  const level = page.getByTestId('water-level');
  await expect(level).toBeVisible();
  const why = page.getByTestId('next-why');
  await expect(why).toContainText('කැලරිමීටරයට ජලය දමන්න'); // pour first
  // pour until it would overfill once the sample is in
  const pour = page.getByTestId('pour');
  await pour.hover();
  await page.mouse.down();
  await expect(level).toHaveAttribute('data-too-much', 'true', { timeout: 30_000 });
  await page.mouse.up();
  await expect(level).toHaveClass(/too-much/);
  await expect(level).toContainText('⚠');
  await expect(why).toContainText('m₂'); // then weigh: Next waits for m₂
  // take a little out at a time until the level is right
  const back = page.getByRole('button', { name: 'ජලය ටිකක් ඉවත් කරන්න' });
  for (let i = 0; i < 40 && !(await level.textContent())!.includes('✓'); i++) await back.click();
  await expect(level).toContainText('✓');
  await expect(level).not.toHaveClass(/too-much/);
  await expect(page.getByTestId('weigh')).toHaveClass(/primary/);
});

test('an overflow in step 5 explains itself and practice can refill from step 3', async ({
  page,
}) => {
  await openExp(page, '?debug=1&seed=7');
  const panel = page.getByTestId('stage-panel');
  const debug = async (id: string) => {
    await page.getByRole('button', { name: 'debug ▸' }).click();
    await page.getByTestId(id).click();
    await page.getByRole('button', { name: 'debug ▾' }).click();
  };
  await debug('debug-skip-m2');
  // overfill well past "too much", so the sample makes it run over
  await page.getByTestId('pour').hover();
  await page.mouse.down();
  await expect(page.getByTestId('water-level')).toHaveAttribute('data-too-much', 'true', {
    timeout: 30_000,
  });
  await page.waitForTimeout(3000);
  await page.mouse.up();
  await debug('debug-skip-transfer'); // weighs this water as it is, heats the sample
  await expect(panel).toHaveAttribute('data-stage', 'transfer');
  await expect(page.getByTestId('spilled-help')).toHaveCount(0);
  await debug('debug-autofill'); // release the sample
  await expect(page.getByTestId('spilled-help')).toBeVisible();
  await expect(page.getByTestId('next-stage')).toBeEnabled(); // carrying on is still allowed
  await page.getByTestId('redo-water').click();
  await page.getByTestId('confirm-yes').click();
  await expect(panel).toHaveAttribute('data-stage', 'm2');
  await expect(page.getByTestId('water-level')).not.toHaveAttribute('data-too-much', 'true');
  // the calorimeter is empty again
  await expect(page.getByTestId('next-why')).toContainText('කැලරිමීටරයට ජලය දමන්න');
  // a clean run from here leaves no overflow (or any other mistake) in the results
  await debug('debug-skip-results');
  await expect(page.getByTestId('results')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('results-mistakes')).toHaveCount(0);
});

test('hint opens in practice mode', async ({ page }) => {
  await openExp(page);
  await page.getByTestId('hint-btn').click();
  await expect(page.getByTestId('hint')).toBeVisible();
});

test('bottom sheet expands from its handle; the number pad fits without scrolling', async ({
  page,
}) => {
  await openExp(page, '?debug=1&seed=7');
  const panel = page.getByTestId('stage-panel');
  const handle = page.getByTestId('sheet-handle');
  // the controls scroll above the footer, never under it (teen tester, exp28)
  const scroll = (await page.getByTestId('stage-scroll').boundingBox())!;
  const foot = (await page.locator('.stage-foot').boundingBox())!;
  expect(scroll.y + scroll.height).toBeLessThanOrEqual(foot.y + 1);
  // a tap goes one size up: half way, then all the way, then back down
  await handle.click();
  await expect(panel).toHaveClass(/\bmid\b/);
  await handle.click();
  await expect(panel).toHaveClass(/expanded/);
  await expect(page.getByTestId('place-calorimeter')).toBeInViewport({ ratio: 1 });
  await handle.click();
  await expect(panel).not.toHaveClass(/expanded|\bmid\b/);

  // m1: open the mass pad; the value, every key and Confirm are on screen at once
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await page.getByTestId('debug-skip-m1').click();
  await page.getByRole('button', { name: 'debug ▾' }).click();
  await expect(panel).toHaveAttribute('data-stage', 'm1');
  await page.getByTestId('enter-mass').click();
  await expect(page.getByTestId('numpad')).toBeVisible();
  const view = page.viewportSize()!;
  const box = (await panel.boundingBox())!;
  for (const el of [
    page.getByTestId('numpad-value'),
    page.locator('.numpad-key').first(),
    page.locator('.numpad-key').last(),
    page.getByTestId('numpad-ok'),
  ]) {
    const b = (await el.boundingBox())!;
    expect(b.y).toBeGreaterThanOrEqual(box.y);
    expect(b.y + b.height).toBeLessThanOrEqual(Math.min(view.height, box.y + box.height) + 1);
  }
  expect(await panel.evaluate((el) => el.scrollTop)).toBe(0);
});

test('eye buttons show a cross-section only in the steps where it helps', async ({ page }) => {
  await openExp(page, '?debug=1&seed=7');
  await expect(page.getByTestId('cut-heater')).toHaveCount(0);
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await page.getByTestId('debug-skip-heat').click();
  await page.getByRole('button', { name: 'debug ▾' }).click();
  await expect(page.getByTestId('stage-panel')).toHaveAttribute('data-stage', 'heat');
  const eye = page.getByTestId('cut-heater');
  await expect(eye).toBeVisible();
  await expect(page.getByTestId('cut-calorimeter')).toHaveCount(0);
  await expect(eye).toHaveAttribute('aria-pressed', 'false');
  await eye.click();
  await expect(eye).toHaveAttribute('aria-pressed', 'true');
  await eye.click();
  await expect(eye).toHaveAttribute('aria-pressed', 'false');
});

test('about screen credits the creator with a portfolio link', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('nav-about').click();
  const link = page.getByTestId('creator-link');
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute('href', 'https://sasakuruppuarachchi.github.io/');
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link.locator('img')).toHaveJSProperty('complete', true);
});

test('about screen shows the motto', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('nav-about').click();
  await expect(page.getByTestId('about-motto')).toContainText('Aloko Udapadi');
});

test('about screen credits the concept and educational content', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('nav-about').click();
  const link = page.getByTestId('concept-link');
  await expect(link).toHaveAttribute('href', 'https://www.facebook.com/RanjanPhysicsGuru/');
  await expect(link).toContainText('රන්ජන් ජයරත්න');
  await expect(page.getByTestId('creator-link')).toContainText('සසංක කුරුප්පු ආරච්චිගේ');
});
