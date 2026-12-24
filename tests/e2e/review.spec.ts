import { expect, test, type Page } from '@playwright/test';
import { skipTheory } from './helpers';

// "Look at your answers" (D86): after an exam only, never in practice.
async function results(page: Page, exam: boolean) {
  if (exam)
    await page.addInitScript(() => {
      localStorage['pg.settings'] = JSON.stringify({ state: { mode: 'exam' }, version: 2 });
    });
  await page.goto('/?debug=1&seed=5');
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp21i').click();
  await skipTheory(page);
  await expect(page.getByTestId('stage-panel')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId('review-toggle')).toHaveCount(0);
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await page.getByTestId('debug-skip-results').click();
  await page.getByRole('button', { name: 'debug ▾' }).click();
  await expect(page.getByTestId('results')).toBeVisible({ timeout: 30_000 });
}

test('an exam ends with a look at every answer', async ({ page }) => {
  await results(page, true);
  await expect(page.getByTestId('review')).toBeHidden();
  const b = (await page.getByTestId('review-toggle').boundingBox())!;
  expect(b.height).toBeGreaterThanOrEqual(44);
  await page.getByTestId('review-toggle').click();
  await expect(page.getByTestId('review')).toBeVisible();
  for (const s of ['count', 'calc', 'viva'])
    await expect(page.getByTestId(`review-${s}`)).toBeVisible();
  const wide = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(wide).toBeLessThanOrEqual(0);
});

test('practice has no such list: it says so at each step', async ({ page }) => {
  await results(page, false);
  await expect(page.getByTestId('review-toggle')).toHaveCount(0);
});
