import { expect, test, type Page } from '@playwright/test';

async function openExp(page: Page, query = '?debug=1&seed=7') {
  await page.goto('/' + query);
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp25').click();
  await expect(page.getByTestId('stage-panel')).toBeVisible({ timeout: 20_000 });
}

async function skipTo(page: Page, id: string) {
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await page.getByTestId('debug-skip-' + id).click();
  const close = page.getByRole('button', { name: 'debug ▾' });
  if (await close.count()) await close.click();
}

/** Type a number on the pad and confirm it (the ?debug=1 bar covers the bottom of the screen, so
 * Confirm gets its click directly). */
async function enter(page: Page, v: number) {
  for (const ch of String(v)) await page.locator('.numpad-key', { hasText: ch }).first().click();
  await page.getByTestId('numpad-ok').dispatchEvent('click');
}

test('exp25: set up, read the barometer and P, then set the mercury at P and read M and θ', async ({
  page,
}) => {
  await openExp(page);
  await page.getByTestId('place-thermo').click();
  await page.getByTestId('place-screen').click();
  await page.getByTestId('bulb-shallow').click();
  await expect(page.getByTestId('bulb-done')).toHaveCount(0);
  await page.getByTestId('bulb-deep').click();
  await page.getByTestId('check-vertical').click();
  await page.getByTestId('next-stage').click();
  await expect(page.getByTestId('stage-panel')).toHaveAttribute('data-stage', 'baro');
  // the barometer and P's mark, read off the zooms
  const atm = Number(await page.getByTestId('baro-zoom').getAttribute('data-mercury'));
  await page.getByTestId('read-atmosphere').click();
  await enter(page, Math.round(atm));
  await expect(page.getByTestId('atmosphere-recorded')).toBeVisible();
  await page.getByTestId('read-pointer').click();
  await enter(page, 300);
  await expect(page.getByTestId('pointer-recorded')).toBeVisible();
  await skipTo(page, 'level');
  await expect(page.getByTestId('stage-panel')).toHaveAttribute('data-stage', 'level');
  await expect(page.getByTestId('zoom-c')).toBeVisible();
  await expect(page.getByTestId('zoom-m')).toBeVisible();
  // move M off and back: the panel says which way
  const down = page.getByTestId('limb-down10');
  expect((await down.boundingBox())!.height).toBeGreaterThanOrEqual(43.95);
  await down.click();
  await down.click();
  await expect(page.getByTestId('mark-off')).toBeVisible();
  await page.getByTestId('limb-up10').click();
  await page.getByTestId('limb-up10').click();
  await expect(page.getByTestId('mark-ok')).toBeVisible();
  const m = Number(await page.getByTestId('zoom-m').getAttribute('data-mercury'));
  const theta = Number(await page.getByTestId('thermo-zoom').getAttribute('data-value'));
  await page.getByTestId('read-level').click();
  await enter(page, Math.round(m));
  await enter(page, Math.round(theta * 2) / 2);
  await expect(page.getByTestId('level-recorded')).toContainText('h =');
});

test('exp25: the graph, the calculation and the results', async ({ page }) => {
  await openExp(page);
  await skipTo(page, 'graph');
  await expect(page.locator('.graph-wrap svg').first()).toBeVisible();
  await skipTo(page, 'calc');
  await expect(page.getByTestId('nb-atm')).toBeVisible();
  // the intercept C is below zero: its pad has the ± key (teen tester round 10)
  await page.getByTestId('calc-C').click();
  await page.getByRole('button', { name: '7', exact: true }).click();
  await page.getByTestId('numpad-sign').click();
  await expect(page.getByTestId('numpad-value')).toContainText('−7');
  await page.getByTestId('numpad-ok').dispatchEvent('click');
  await expect(page.getByTestId('calc-C')).toContainText('−7');
  await skipTo(page, 'results');
  await expect(page.getByTestId('results-gamma')).toContainText('10⁻³');
  await expect(page.getByTestId('results-apparatus')).toBeVisible();
});
