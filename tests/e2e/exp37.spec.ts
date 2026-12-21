import { expect, test, type Page } from '@playwright/test';

async function openExp(page: Page, query = '?debug=1&seed=7') {
  await page.goto('/' + query);
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp37').click();
  await expect(page.getByTestId('stage-panel')).toBeVisible({ timeout: 20_000 });
}

async function skipTo(page: Page, id: string) {
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await page.getByTestId('debug-skip-' + id).click();
  const close = page.getByRole('button', { name: 'debug ▾' });
  if (await close.count()) await close.click();
}

test('exp37: set R on the box, then balance with k₁ and the timer', async ({ page }) => {
  await openExp(page);
  await skipTo(page, 'setR');
  await expect(page.getByTestId('stage-panel')).toHaveAttribute('data-stage', 'setR');
  await expect(page.getByTestId('r-value')).toContainText('0 Ω');
  await expect(page.getByTestId('r-tip')).toContainText('10');
  await skipTo(page, 'balance');
  await expect(page.getByTestId('balance-target')).toContainText('10 Ω');
  for (const r of [1, 2, 3, 4]) {
    const row = page.getByTestId(`jockey-strip-${r}`);
    await expect(row).toBeVisible();
    expect((await row.boundingBox())!.height, `row ${r}`).toBeGreaterThanOrEqual(43.95);
  }
  await page.getByTestId('key-k3').click();
  await expect(page.getByTestId('key-k3')).toHaveAttribute('aria-pressed', 'true');
  const k1 = page.getByTestId('key-k1');
  await k1.scrollIntoViewIfNeeded();
  await k1.click();
  await expect(k1).toHaveAttribute('aria-pressed', 'true');
  // the k₁ timer counts while the cell delivers current
  await expect(page.getByTestId('load-chip')).toBeVisible({ timeout: 5_000 });
  const row1 = (await page.getByTestId('jockey-strip-1').boundingBox())!;
  await page.mouse.click(row1.x + row1.width * 0.1, row1.y + row1.height / 2);
  await expect(page.getByTestId('galvo-dial')).toBeVisible();
  await expect(page.getByTestId('scale-zoom')).toBeVisible();
  await k1.click();
  await expect(page.getByTestId('load-chip')).toHaveCount(0);
});

test('exp37: table, graph and results', async ({ page }) => {
  await openExp(page);
  await skipTo(page, 'table');
  await expect(page.getByTestId('notebook')).toBeVisible();
  await skipTo(page, 'graph');
  await expect(page.getByTestId('line-graph')).toBeVisible();
  await skipTo(page, 'results');
  await expect(page.getByTestId('results-r')).toContainText('Ω');
  await expect(page.getByTestId('results-diff')).toBeVisible();
});
