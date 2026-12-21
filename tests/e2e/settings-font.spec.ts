import { expect, test } from '@playwright/test';

test('text size: 15 px by default, changed in Settings, kept after a reload (D65)', async ({
  page,
}) => {
  await page.goto('/');
  const root = () => page.evaluate(() => getComputedStyle(document.documentElement).fontSize);
  expect(await root()).toBe('15px');
  await page.getByTestId('nav-settings').or(page.getByText('Settings')).first().click();
  await expect(page.getByTestId('font-15')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('.font-sizes .btn')).toHaveCount(6);
  // the six sizes fit on one row, and the chosen one's ✓ does not overflow its button (D66)
  const row = () =>
    page.$$eval('.font-sizes .btn', (bs) => ({
      rows: new Set(bs.map((b) => Math.round(b.getBoundingClientRect().top))).size,
      overflow: bs.some((b) => b.scrollWidth > b.clientWidth),
    }));
  expect(await row()).toEqual({ rows: 1, overflow: false });
  await page.getByTestId('font-13').click();
  expect(await root()).toBe('13px');
  await page.getByTestId('font-20').click();
  expect(await root()).toBe('20px');
  expect(await row()).toEqual({ rows: 1, overflow: false });
  await page.getByTestId('font-18').click();
  expect(await root()).toBe('18px');
  await page.reload();
  expect(await root()).toBe('18px');
});
