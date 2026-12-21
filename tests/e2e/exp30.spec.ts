import { expect, test, type Page } from '@playwright/test';

async function openExp(page: Page, query = '') {
  await page.goto('/' + query);
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp30').click();
  await expect(page.getByTestId('stage-panel')).toBeVisible({ timeout: 20_000 });
}

async function skipTo(page: Page, id: string) {
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await page.getByTestId('debug-skip-' + id).click();
  await page.getByRole('button', { name: 'debug ▾' }).click();
}

test('exp30: the fan switch is on at the start and can be switched off', async ({ page }) => {
  await openExp(page, '?debug=1&seed=7');
  const fan = page.getByTestId('fan-switch');
  await expect(fan).toHaveAttribute('aria-pressed', 'true');
  await expect(fan).toContainText('on');
  await fan.click();
  await expect(fan).toHaveAttribute('aria-pressed', 'false');
  await expect(fan).toContainText('off');
  const box = await fan.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(43.95);
});

test('exp30: without the dry reference, practice mode asks before going on', async ({ page }) => {
  await openExp(page, '?debug=1&seed=7');
  for (const item of ['supports', 'calorimeter', 'iceBowl'])
    await page.getByTestId('place-' + item).click();
  await page.getByTestId('next-stage').click();
  await expect(page.getByTestId('confirm')).toBeVisible();
  await page.getByTestId('confirm-no').click();
  await expect(page.getByTestId('stage-panel')).toHaveAttribute('data-stage', 'setup');
});

test('exp30: cooling by hand: a piece goes in, the walls can be compared', async ({ page }) => {
  await openExp(page, '?debug=1&seed=7');
  await skipTo(page, 'cool');
  await expect(page.getByTestId('stage-panel')).toHaveAttribute('data-stage', 'cool');
  await expect(page.getByTestId('stage-note')).toContainText('1/4');
  await page.getByTestId('add-piece').click();
  await expect(page.getByTestId('ice-status')).toContainText('1');
  await page.getByTestId('look-walls').click();
  await expect(page.getByTestId('wall-words')).toBeVisible();
  await expect(page.getByTestId('look-close')).toBeVisible();
});

test('exp30: auto-filled run, the table in the notebook, results and history', async ({ page }) => {
  await openExp(page, '?debug=1&seed=11');
  await skipTo(page, 'calc');
  await expect(page.getByTestId('svp-table')).toBeVisible();
  await expect(page.getByTestId('svp-table')).toContainText('2.338'); // 20.0 °C
  await skipTo(page, 'results');
  await expect(page.getByTestId('results')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('results-RH')).toContainText('%');
  await expect(page.getByTestId('results-saved')).not.toBeEmpty();
  await page.goto('/');
  await page.getByTestId('nav-history').click();
  await expect(page.getByTestId('history-item')).toHaveCount(1);
  await expect(page.getByTestId('history-item')).toContainText('%');
});

test('exp30: notice after trial 1, and the offer to go on with one trial', async ({ page }) => {
  await openExp(page, '?debug=1&seed=7');
  const panel = page.getByTestId('stage-panel');
  await skipTo(page, 'warm');
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await page.getByTestId('debug-autofill').click();
  await page.getByRole('button', { name: 'debug ▾' }).click();
  await page.getByTestId('next-stage').click();
  await expect(page.getByTestId('confirm')).toBeVisible();
  await expect(page.getByTestId('confirm-yes')).toContainText('Do trials 2–4');
  // the ?debug=1 panel can cover this button on a phone; press it directly
  await page.getByTestId('confirm-yes').dispatchEvent('click');
  await expect(panel).toHaveAttribute('data-stage', 'cool');
  const notice = page.getByTestId('notice');
  await expect(notice).toContainText('Trial 1 done');
  await expect(notice).toContainText('Starting trial 2');
});
