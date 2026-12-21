import { expect, test, type Page } from '@playwright/test';

async function openExp(page: Page, query = '?debug=1&seed=7') {
  await page.goto('/' + query);
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp35').click();
  await expect(page.getByTestId('stage-panel')).toBeVisible({ timeout: 20_000 });
}

async function skipTo(page: Page, id: string) {
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await page.getByTestId('debug-skip-' + id).click();
  const close = page.getByRole('button', { name: 'debug ▾' });
  if (await close.count()) await close.click();
}

test('exp35: the balance step: four wire rows, Q, keys, a tap that moves the needle', async ({
  page,
}) => {
  await openExp(page);
  await skipTo(page, 'balance');
  await expect(page.getByTestId('stage-panel')).toHaveAttribute('data-stage', 'balance');
  for (const r of [1, 2, 3, 4]) {
    const row = page.getByTestId(`jockey-strip-${r}`);
    await expect(row).toBeVisible();
    expect((await row.boundingBox())!.height, `row ${r}`).toBeGreaterThanOrEqual(43.95);
  }
  await expect(page.getByTestId('balance-target')).toContainText('C');
  const qd = page.getByTestId('q-D');
  await qd.click();
  await expect(qd).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('q-C').click();
  await page.getByTestId('key-k1').click();
  await expect(page.getByTestId('key-k1')).toHaveAttribute('aria-pressed', 'true');
  // a touch near A on wire 1: the needle swings (protected, so it does not slam)
  const row1 = (await page.getByTestId('jockey-strip-1').boundingBox())!;
  await page.mouse.click(row1.x + row1.width * 0.1, row1.y + row1.height / 2);
  await expect(page.getByTestId('jockey-state')).toBeVisible();
  await expect(page.getByTestId('galvo-dial')).toBeVisible();
  await expect(page.getByTestId('scale-zoom')).toBeVisible();
});

test('exp35: the graph method driver, then the graph and the results', async ({ page }) => {
  await openExp(page);
  await skipTo(page, 'power');
  await expect(page.getByTestId('stage-panel')).toHaveAttribute('data-stage', 'power');
  await page.getByTestId('use-pack').click();
  await page.getByTestId('box-in').click();
  await expect(page.getByTestId('r0-value')).toContainText('Ω');
  await skipTo(page, 'graph');
  await expect(page.getByTestId('line-graph')).toBeVisible();
  await skipTo(page, 'results');
  await expect(page.getByTestId('results-ratio')).toBeVisible();
  await expect(page.getByTestId('results-methods')).toContainText('(a)');
  await expect(page.getByTestId('results-agree')).toBeVisible();
});
