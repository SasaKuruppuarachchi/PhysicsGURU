import { expect, test, type Page } from '@playwright/test';

const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test('home opens the virtual lab; Back goes list → home (D70)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/');
  await expect(page.getByTestId('open-lab')).toBeInViewport();
  expect(await sideways(page)).toBeLessThanOrEqual(0);
  await page.getByTestId('open-lab').click();
  await expect(page.getByTestId('lab-list')).toBeVisible();
  await expect(page.locator('[data-testid^="start-"]')).toHaveCount(16);
  expect(await sideways(page)).toBeLessThanOrEqual(0);
  await page.getByTestId('tab-electricity').click();
  await expect(page.getByTestId('tab-electricity')).toHaveAttribute('aria-current', 'true');
  await page.goBack();
  await expect(page.getByTestId('open-lab')).toBeVisible();
});

test("the phone's Back asks before it leaves an unfinished practical", async ({ page }) => {
  await page.goto('/?debug=1&seed=7');
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp26').click();
  await expect(page.getByTestId('stage-panel')).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await page.getByTestId('debug-skip-m1').click();
  await page.getByRole('button', { name: 'debug ▾' }).click();
  await page.goBack();
  const ask = page.locator('.confirm');
  await expect(ask).toBeVisible();
  await expect(page.getByTestId('exp26-screen')).toBeVisible();
  await ask.locator('.btn').first().click(); // stay
  await expect(ask).toHaveCount(0);
  await page.goBack();
  await ask.locator('.btn.primary').click(); // leave
  await expect(page.getByTestId('lab-list')).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('open-lab')).toBeVisible();
});

test('after a result home shows the next practical and the XP, inside a 360 px screen', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/?debug=1&seed=7');
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp26').click();
  await expect(page.getByTestId('stage-panel')).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await page.getByTestId('debug-skip-results').click();
  await expect(page.getByTestId('results-saved')).not.toBeEmpty({ timeout: 60_000 });
  await page.getByTestId('leave').click();
  await expect(page.getByTestId('exp26-best')).toBeVisible();
  await page.getByTestId('lab-back').click();
  await expect(page.getByTestId('next-exp27')).toBeVisible();
  await expect(page.getByTestId('home-xp')).toContainText('1/16');
  expect(await sideways(page)).toBeLessThanOrEqual(0);
});
