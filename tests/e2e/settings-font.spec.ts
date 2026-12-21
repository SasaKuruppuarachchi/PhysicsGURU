import { expect, test } from '@playwright/test';

test('text size: 15 px by default, changed in Settings, kept after a reload (D65)', async ({
  page,
}) => {
  await page.goto('/');
  const root = () => page.evaluate(() => getComputedStyle(document.documentElement).fontSize);
  expect(await root()).toBe('15px');
  await page.getByTestId('nav-settings').or(page.getByText('Settings')).first().click();
  await expect(page.getByTestId('font-15')).toHaveAttribute('aria-checked', 'true');
  // the five sizes fit on one row
  const tops = await page.$$eval('.font-sizes .btn', (bs) =>
    bs.map((b) => b.getBoundingClientRect().top),
  );
  expect(new Set(tops).size).toBe(1);
  await page.getByTestId('font-18').click();
  expect(await root()).toBe('18px');
  await page.reload();
  expect(await root()).toBe('18px');
});
