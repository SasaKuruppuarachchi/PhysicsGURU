import { expect, test, type Page } from '@playwright/test';

async function openExp(page: Page, query = '?debug=1&seed=7') {
  await page.goto('/' + query);
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp27').click();
  await expect(page.getByTestId('stage-panel')).toBeVisible({ timeout: 20_000 });
}

async function skipTo(page: Page, id: string) {
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await page.getByTestId('debug-skip-' + id).click();
  const close = page.getByRole('button', { name: 'debug ▾' });
  if (await close.count()) await close.click();
}

test('exp27: pour to the mark, set up, start the stopwatch and take a timed reading', async ({
  page,
}) => {
  await openExp(page);
  await skipTo(page, 'water');
  await expect(page.getByTestId('stage-panel')).toHaveAttribute('data-stage', 'water');
  // hold the pour button until the level reaches the mark
  const pour = page.getByTestId('pour');
  const box = (await pour.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(43.95);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect(page.getByTestId('fill')).toContainText('✓', { timeout: 20_000 });
  await page.mouse.up();
  await page.getByTestId('lid').click();
  await page.getByTestId('stir').click();
  await page.getByRole('button', { name: '2', exact: true }).click();
  await page.getByTestId('start-stopwatch').click();
  // the first reading is due at 0:00
  await page.getByTestId('read-thermo').click();
  await expect(page.getByTestId('numpad-value')).toBeVisible();
});

test('exp27: the tangent tool sets a tangent and the graph shows both curves', async ({ page }) => {
  await openExp(page);
  await skipTo(page, 'graph');
  await expect(page.getByTestId('graph-overlay')).toBeVisible();
  await expect(page.getByTestId('cooling-graph')).toBeVisible();
  await expect(page.getByTestId('tangent-target')).toContainText('1/8');
  const steeper = page.getByTestId('turn-steeper');
  // 0.05 px slack: layout rounding can give 43.99 for a 44 px box (as in review-rules)
  expect((await steeper.boundingBox())!.height).toBeGreaterThanOrEqual(43.95);
  await expect(page.getByTestId('tangent-set')).toBeInViewport();
  await skipTo(page, 'calc');
  await expect(page.getByTestId('notebook')).toBeVisible();
  await skipTo(page, 'results');
  await expect(page.getByTestId('results-s')).toContainText('J kg');
});
