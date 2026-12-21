import { expect, test } from '@playwright/test';
import { skipTheory } from './helpers';

test('the 3D view survives many taps on the sheet (one WebGL context, D68)', async ({ page }) => {
  const lost: string[] = [];
  page.on('console', (m) => {
    if (/context lost|too many active webgl/i.test(m.text())) lost.push(m.text());
  });
  await page.goto('/?seed=7');
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp26').click();
  await skipTheory(page);
  await expect(page.getByTestId('stage-panel')).toBeVisible({ timeout: 20_000 });
  for (let i = 0; i < 24; i++) {
    const h = (await page.locator('.sheet-handle').boundingBox())!;
    await page.mouse.click(h.x + 60, h.y + 12);
    await page.waitForTimeout(80);
  }
  expect(lost).toEqual([]);
});
