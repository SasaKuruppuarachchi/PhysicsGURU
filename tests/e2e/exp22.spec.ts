import { expect, test, type Page } from '@playwright/test';

async function openExp(page: Page, id: string, query = '?debug=1&seed=7') {
  await page.goto('/' + query);
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-' + id).click();
  await expect(page.getByTestId('stage-panel')).toBeVisible({ timeout: 20_000 });
}

async function skipTo(page: Page, id: string) {
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await page.getByTestId('debug-skip-' + id).click();
  const close = page.getByRole('button', { name: 'debug ▾' });
  if (await close.count()) await close.click();
}

test('exp22i: the eye view swings and a reading needs no parallax', async ({ page }) => {
  await openExp(page, 'exp22i');
  await skipTo(page, 'real');
  await expect(page.getByTestId('stage-panel')).toHaveAttribute('data-stage', 'real');
  await expect(page.getByTestId('eye-view')).toBeVisible();
  const side = page.getByTestId('eye-side');
  await expect(side).toBeVisible();
  expect((await side.boundingBox())!.height).toBeGreaterThanOrEqual(43.95);
  await side.fill('-1');
  await side.fill('1');
  // the view is the 3D scene: the whole bench stays in a second live view, and a tap on it steps
  // back out of the eye (D67)
  await page.getByTestId('inset-view').click();
  await expect(page.getByTestId('look-through')).toBeVisible();
  await expect(side).toHaveCount(0);
  await page.getByTestId('look-through').click();
  await expect(side).toBeVisible();
  // the slide buttons move the search pin by 1 cm
  const right = page.getByTestId('slide-search-r1');
  await right.scrollIntoViewIfNeeded();
  await right.click();
  await expect(page.getByTestId('read-image')).toBeVisible();
});

test('exp22ii: a negative 1/v is typed with the ± key', async ({ page }) => {
  await openExp(page, 'exp22ii');
  await skipTo(page, 'table');
  await expect(page.getByTestId('notebook')).toBeVisible();
  await page.getByTestId('calc-invV').click();
  // the sheet opens half way for the pad: every key is on screen without scrolling (T33)
  for (const k of ['7', '4', '1', '0'])
    await expect(page.getByRole('button', { name: k, exact: true })).toBeInViewport({ ratio: 1 });
  for (const k of ['5', '.', '2']) await page.getByRole('button', { name: k, exact: true }).click();
  const sign = page.getByTestId('numpad-sign');
  expect((await sign.boundingBox())!.height).toBeGreaterThanOrEqual(43.95);
  await sign.click();
  await expect(page.getByTestId('numpad-value')).toContainText('−5.2');
  await page.getByTestId('numpad-ok').click();
  await expect(page.getByTestId('calc-invV')).toContainText('−5.2');
});

test('exp22i: rough, graph and results', async ({ page }) => {
  await openExp(page, 'exp22i');
  await skipTo(page, 'rough');
  await expect(page.getByTestId('card-view')).toBeVisible();
  await expect(page.getByTestId('slide-card-r1')).toBeInViewport();
  await skipTo(page, 'graph');
  await expect(page.getByTestId('line-graph')).toBeVisible();
  await skipTo(page, 'results');
  await expect(page.getByTestId('results-f')).toContainText('cm');
});
