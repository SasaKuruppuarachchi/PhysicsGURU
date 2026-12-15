import { expect, test, type Page } from '@playwright/test';

async function openExp(page: Page, query = '') {
  await page.goto('/' + query);
  await page.getByTestId('start-exp26').click();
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

test('auto-filled run reaches the end of stage 7 with no mistakes', async ({ page }) => {
  await openExp(page, '?debug=1&seed=11');
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await page.getByTestId('debug-skip-next').click();
  await expect(page.getByTestId('stage-panel')).toHaveAttribute('data-stage', 'next', {
    timeout: 30_000,
  });
  const summary = await page.getByTestId('summary').innerText();
  expect(summary).toMatch(/m₁ \d+\.\d+ g · m₂ \d+\.\d+ g · m₃ \d+\.\d+ g/);
  await expect(page.getByTestId('debug-panel')).toContainText('mistakes: —');
});

test('hint opens in practice mode', async ({ page }) => {
  await openExp(page);
  await page.getByTestId('hint-btn').click();
  await expect(page.getByTestId('hint')).toBeVisible();
});
