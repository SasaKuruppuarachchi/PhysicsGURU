import { expect, test } from '@playwright/test';

test('the theory intro plays once, asks for a guess, and becomes the practical (D72)', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?seed=7');
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp26').click();
  await expect(page.getByTestId('theory')).toBeVisible();
  await expect(page.getByTestId('stage-panel')).toHaveCount(0);
  const guess = page.getByTestId('guess-1');
  await expect(guess).toBeVisible({ timeout: 40_000 });
  expect((await guess.boundingBox())!.height).toBeGreaterThanOrEqual(43.95);
  await guess.click();
  await expect(page.locator('.theory-yours')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('.theory-yours')).toContainText('64 °C');
  // it goes on into the lab by itself: one canvas, step 1
  await expect(page.getByTestId('stage-panel')).toBeVisible({ timeout: 40_000 });
  await expect(page.getByTestId('theory')).toHaveCount(0, { timeout: 10_000 });
  await expect(page.locator('canvas')).toHaveCount(1);
  // again from its button; Skip can be pressed (the 🐞 button once lay over it)
  await page.getByTestId('theory-replay').click();
  await page.getByTestId('theory-skip').click();
  await expect(page.getByTestId('theory')).toHaveCount(0, { timeout: 15_000 });
  // the next visit starts with the practical
  await page.reload();
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp26').click();
  await expect(page.getByTestId('stage-panel')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId('theory')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('with reduced motion the intro is stills with a Next button', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?seed=7');
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp26').click();
  for (let i = 0; i < 7; i++) await page.getByTestId('theory-next').click();
  await expect(page.getByTestId('stage-panel')).toBeVisible({ timeout: 20_000 });
});
