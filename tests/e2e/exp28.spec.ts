import { expect, test, type Page } from '@playwright/test';

async function openExp(page: Page, query = '') {
  await page.goto('/' + query);
  await page.getByTestId('open-lab').click();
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

test('exp28: notice after trial 1; after trial 2 the student may go to the calculation', async ({
  page,
}) => {
  await openExp(page, '?debug=1&seed=7');
  const panel = page.getByTestId('stage-panel');
  const fillAndNext = async () => {
    await page.getByRole('button', { name: 'debug ▸' }).click();
    await page.getByTestId('debug-autofill').click();
    await page.getByRole('button', { name: 'debug ▾' }).click();
    await page.getByTestId('next-stage').click();
  };
  await skipTo(page, 'm3');
  await fillAndNext();
  await expect(panel).toHaveAttribute('data-stage', 'm2');
  const notice = page.getByTestId('notice');
  await expect(notice).toContainText('Trial 1 done');
  await expect(notice).toContainText('Starting trial 2');
  await expect(notice).toBeHidden({ timeout: 8_000 }); // fades by itself

  await skipTo(page, 'm3'); // trial 2
  await expect(page.getByTestId('stage-note')).toContainText('2/4');
  await fillAndNext();
  await expect(page.getByTestId('confirm')).toBeVisible();
  await expect(page.getByTestId('confirm-yes')).toContainText('Do trials 3–4');
  await page.getByTestId('confirm-no').click();
  await expect(panel).toHaveAttribute('data-stage', 'calc');
  await expect(notice).toContainText('On to the calculation with 2 trials');
});
