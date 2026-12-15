import { expect, test } from '@playwright/test';

test('home and Experiment 26 load offline after one online visit', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.getByTestId('exp26-card')).toBeVisible();

  // Wait until the service worker is active and controls the page.
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise<void>((r) =>
        navigator.serviceWorker.addEventListener('controllerchange', () => r(), { once: true }),
      );
    }
    return reg.active?.state;
  });

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByTestId('exp26-card')).toBeVisible();
  await expect(page.locator('h1')).toHaveText('PhysicsGURU');

  // The lazily loaded experiment chunk must come from the precache too.
  await page.getByTestId('start-exp26').click();
  await expect(page.getByTestId('exp26-screen')).toBeVisible({ timeout: 20_000 });

  // Fonts are self-hosted and precached.
  const sinhalaFontOk = await page.evaluate(async () => {
    await document.fonts.ready;
    return document.fonts.check('16px "Noto Sans Sinhala"', 'සිංහල');
  });
  expect(sinhalaFontOk).toBe(true);
});
