import { expect, test } from '@playwright/test';
import { skipTheory } from './helpers';

test('home and Experiment 26 load offline after one online visit', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.getByTestId('open-lab')).toBeVisible();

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
  await expect(page.getByTestId('open-lab')).toBeVisible();
  await expect(page.locator('h1')).toHaveText('Physicsගුරු');

  // The pictures of the door and the list, then the lazily loaded experiment chunk, must come
  // from the precache too.
  const drawn = (src: string) =>
    expect
      .poll(() =>
        page.locator(`img[src="${src}"]`).evaluate((i: HTMLImageElement) => i.naturalWidth),
      )
      .toBeGreaterThan(0);
  await drawn('/thumbs/hero.webp');
  await page.getByTestId('open-lab').click();
  await drawn('/thumbs/exp21i.webp');
  await page.getByTestId('start-exp26').click();
  await skipTheory(page);
  await expect(page.getByTestId('exp26-screen')).toBeVisible({ timeout: 20_000 });

  // Fonts are self-hosted and precached.
  const sinhalaFontOk = await page.evaluate(async () => {
    await document.fonts.ready;
    return document.fonts.check('16px "Noto Sans Sinhala"', 'සිංහල');
  });
  expect(sinhalaFontOk).toBe(true);
});
