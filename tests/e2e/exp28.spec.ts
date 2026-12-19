import { expect, test, type Page } from '@playwright/test';

async function openExp(page: Page, query = '') {
  await page.goto('/' + query);
  await page.getByTestId('start-exp28').click();
  await expect(page.getByTestId('stage-panel')).toBeVisible({ timeout: 20_000 });
}

async function skipTo(page: Page, id: string) {
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await page.getByTestId('debug-skip-' + id).click();
  await page.getByRole('button', { name: 'debug ▾' }).click();
}

test('exp28: the calorimeter needs its wooden supports first', async ({ page }) => {
  await openExp(page, '?debug=1&seed=7');
  await page.getByTestId('place-calorimeter').click();
  await expect(page.getByTestId('stage-panel')).toContainText('⚠');
  await expect(page.getByTestId('place-calorimeter')).toBeVisible();
  await page.getByTestId('place-supports').click();
  await page.getByTestId('place-calorimeter').click();
  await expect(page.getByTestId('place-calorimeter')).toHaveCount(0);
});

test('exp28: a piece by hand, taken, blotted and lowered to the water', async ({ page }) => {
  await openExp(page, '?debug=1&seed=7');
  await skipTo(page, 'ice');
  await expect(page.getByTestId('stage-panel')).toHaveAttribute('data-stage', 'ice');
  await expect(page.getByTestId('stage-note')).toContainText('1/4');
  await expect(page.getByTestId('cut-calorimeter')).toBeVisible();
  await page.getByTestId('take-piece').click();
  await page.getByTestId('blot-piece').click();
  await expect(page.getByTestId('blot-piece')).toBeDisabled();
  // hold the lower button until the piece reaches the water and is let go there
  await page.getByTestId('lower-piece').hover(); // scrolls it into view first
  await page.mouse.down();
  await expect(page.getByTestId('piece-height')).toBeVisible({ timeout: 5_000 });
  await expect(page.getByTestId('take-piece')).toBeVisible({ timeout: 10_000 });
  await page.mouse.up();
  await expect(page.getByTestId('ice-status')).toContainText('1');
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await expect(page.getByTestId('debug-panel')).toContainText('mistakes: —');
});

test('exp28: auto-filled run through four trials, results and history', async ({ page }) => {
  await openExp(page, '?debug=1&seed=11');
  await skipTo(page, 'results');
  await expect(page.getByTestId('results')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('results-L')).toContainText('10⁵');
  await expect(page.getByTestId('results-trials')).toContainText('L₄');
  await expect(page.getByTestId('results-saved')).not.toBeEmpty();
  await page.goto('/');
  await page.getByTestId('nav-history').click();
  await expect(page.getByTestId('history-item')).toHaveCount(1);
  await expect(page.getByTestId('history-item')).toContainText('J kg⁻¹');
});
