import { expect, test, type Page } from '@playwright/test';

async function openExp(page: Page, query = '?debug=1&seed=7') {
  await page.goto('/' + query);
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp34').click();
  await expect(page.getByTestId('stage-panel')).toBeVisible({ timeout: 20_000 });
}

async function skipTo(page: Page, id: string) {
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await page.getByTestId('debug-skip-' + id).click();
  const close = page.getByRole('button', { name: 'debug ▾' });
  if (await close.count()) await close.click();
}

test('exp34: set-up refuses the box in the left gap, then the coil goes there', async ({
  page,
}) => {
  await openExp(page);
  for (const item of ['cell', 'k2', 'galvo', 'protect', 'jockey', 'thermo'])
    await page.getByTestId('place-' + item).click();
  await page.getByTestId('gap-left-box').click();
  await expect(page.locator('.stage-panel .feedback')).toBeVisible();
  await page.getByTestId('gap-left-coil').click();
  await expect(page.getByTestId('gaps-done')).toBeVisible();
  await page.getByTestId('next-stage').click();
  await expect(page.getByTestId('stage-panel')).toHaveAttribute('data-stage', 'wire');
});

test('exp34: the bath: flame buttons, stirring, the thermometer zoom', async ({ page }) => {
  await openExp(page);
  // the first reading is at room temperature: skip it to reach a heating step
  await skipTo(page, 'temp');
  await expect(page.getByTestId('stage-panel')).toHaveAttribute('data-stage', 'temp');
  await expect(page.getByTestId('temp-target')).toBeVisible();
  await expect(page.getByTestId('thermo-zoom')).toBeVisible();
  await expect(page.getByTestId('bath-readout')).toContainText('°C');
  const high = page.getByTestId('flame-high');
  await high.click();
  await expect(high).toHaveAttribute('aria-pressed', 'true');
  const stir = page.getByTestId('stir');
  await stir.click();
  await expect(stir).toHaveAttribute('aria-pressed', 'true');
  for (const id of ['flame-off', 'flame-hold', 'flame-high', 'stir']) {
    const b = await page.getByTestId(id).boundingBox();
    expect(b!.height, id).toBeGreaterThanOrEqual(43.95);
  }
});

test('exp34: auto run reaches the graph and the results with α', async ({ page }) => {
  await openExp(page);
  await skipTo(page, 'graph');
  await expect(page.getByTestId('line-graph')).toBeVisible();
  await expect(page.getByTestId('handle-1')).toBeVisible();
  await skipTo(page, 'results');
  await expect(page.getByTestId('results-alpha')).toContainText('°C');
  await expect(page.getByTestId('results-points')).toBeVisible();
});

test('exp34: toggling the keys does not move the jockey strip (tester round 5)', async ({
  page,
}) => {
  await openExp(page);
  await skipTo(page, 'balance');
  const strip = page.getByTestId('jockey-strip');
  // Playwright scrolls a half-hidden button into view before it clicks: do that first
  await page.getByTestId('key-k1').scrollIntoViewIfNeeded();
  const y0 = (await strip.boundingBox())!.y;
  await page.getByTestId('key-k1').click();
  await expect(page.getByTestId('key-k1')).toHaveAttribute('aria-pressed', 'true');
  expect((await strip.boundingBox())!.y).toBeCloseTo(y0, 0);
  await page.getByTestId('key-k1').click();
  expect((await strip.boundingBox())!.y).toBeCloseTo(y0, 0);
});
