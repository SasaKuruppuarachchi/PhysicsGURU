import { expect, test, type Page } from '@playwright/test';

async function openExp(page: Page, query = '') {
  await page.goto('/' + query);
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp29').click();
  await expect(page.getByTestId('stage-panel')).toBeVisible({ timeout: 20_000 });
}

async function skipTo(page: Page, id: string) {
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await page.getByTestId('debug-skip-' + id).click();
  await page.getByRole('button', { name: 'debug ▾' }).click();
}

test('exp29: supports need the jacket; the pressure tube goes under the water', async ({
  page,
}) => {
  await openExp(page, '?debug=1&seed=7');
  await page.getByTestId('place-supports').click();
  await expect(page.getByTestId('stage-panel')).toContainText('⚠');
  await expect(page.getByTestId('place-supports')).toBeVisible();
  await page.getByTestId('place-jacket').click();
  await page.getByTestId('place-supports').click();
  await page.getByTestId('place-screen').click();
  await expect(page.getByTestId('place-supports')).toHaveCount(0);
  await expect(page.getByTestId('light-burner')).toBeDisabled();
  await page.getByTestId('tube-shallow').click();
  await expect(page.getByTestId('tube-done')).toHaveCount(0);
  await page.getByTestId('tube-deep').click();
  await expect(page.getByTestId('tube-done')).toBeVisible();
  await page.getByTestId('light-burner').click();
  await expect(page.getByTestId('burner-lit')).toBeVisible();
});

test('exp29: the jet lowered to just above the water, and its tip wiped', async ({ page }) => {
  await openExp(page, '?debug=1&seed=7');
  await skipTo(page, 'steam');
  await expect(page.getByTestId('stage-panel')).toHaveAttribute('data-stage', 'steam');
  await expect(page.getByTestId('stage-note')).toContainText('1/4');
  await expect(page.getByTestId('jet-zoom')).toBeVisible();
  await expect(page.getByTestId('thermo-strip')).toBeVisible();
  for (let i = 0; i < 12 && (await page.getByTestId('jet-ok').count()) === 0; i++) {
    await page.getByTestId('jet-downCoarse').click();
  }
  await expect(page.getByTestId('jet-ok')).toBeVisible();
  await page.getByTestId('wipe').click();
  await expect(page.getByTestId('drop-state')).toBeVisible();
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await expect(page.getByTestId('debug-panel')).toContainText('mistakes: —');
});

test('exp29: auto-filled run through four trials, results and history', async ({ page }) => {
  await openExp(page, '?debug=1&seed=11');
  await skipTo(page, 'results');
  await expect(page.getByTestId('results')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('results-L')).toContainText('10⁶');
  await expect(page.getByTestId('results-trials')).toContainText('L₄');
  await expect(page.getByTestId('results-saved')).not.toBeEmpty();
  await page.goto('/');
  await page.getByTestId('nav-history').click();
  await expect(page.getByTestId('history-item')).toHaveCount(1);
  await expect(page.getByTestId('history-item')).toContainText('10⁶ J kg⁻¹');
});

test('exp29: notice after trial 1; after trial 2 the student may go to the calculation', async ({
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

  await skipTo(page, 'm3'); // trial 2
  await expect(page.getByTestId('stage-note')).toContainText('2/4');
  await fillAndNext();
  await expect(page.getByTestId('confirm')).toBeVisible();
  await expect(page.getByTestId('confirm-yes')).toContainText('Do trials 3–4');
  await page.getByTestId('confirm-no').click();
  await expect(panel).toHaveAttribute('data-stage', 'calc');
});
