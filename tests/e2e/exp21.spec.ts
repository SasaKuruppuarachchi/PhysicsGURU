import { expect, test, type Page } from '@playwright/test';

async function openExp(page: Page, id: 'exp21i' | 'exp21ii', query = '?debug=1&seed=7') {
  await page.goto('/' + query);
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-' + id).click();
  await expect(page.getByTestId('stage-panel')).toBeVisible({ timeout: 20_000 });
}

async function skipTo(page: Page, id: string) {
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await page.getByTestId('debug-skip-' + id).click();
  await page.getByRole('button', { name: 'debug ▾' }).click();
  if (id !== 'results')
    await expect(page.getByTestId('stage-panel')).toHaveAttribute('data-stage', id);
}

test('exp21(i): the sodium lamp goes to the slit and is switched on', async ({ page }) => {
  await openExp(page, 'exp21i');
  await expect(page.getByTestId('next-stage')).toBeDisabled();
  await page.getByTestId('place-lamp').click();
  await page.getByTestId('lamp-switch').click();
  await expect(page.getByTestId('next-stage')).toBeEnabled();
});

test('exp21(i): the eyepiece sharpens the cross-wires in the telescope view', async ({ page }) => {
  await openExp(page, 'exp21i');
  await skipTo(page, 'eyepiece');
  await expect(page.getByTestId('telescope-view')).toBeVisible();
  await expect(page.getByTestId('knob-eyepiece')).toBeVisible();
  await expect(page.getByTestId('next-stage')).toBeDisabled();
});

test('exp21(i): levelling shows both reflections and the three screws', async ({ page }) => {
  await openExp(page, 'exp21i');
  await skipTo(page, 'level');
  await page.getByTestId('place-prism').click();
  // a face's row appears once its image has been found (P: face AB, to the left)
  await expect(page.getByTestId('view-hint')).toBeVisible();
  await expect(page.getByTestId('level-P')).toHaveCount(0);
  for (let k = 0; k < 30 && !(await page.getByTestId('image-reflectAB').count()); k++)
    await page.getByTestId('tel-left-big').click();
  await expect(page.getByTestId('level-P')).toBeVisible();
  for (const k of ['D', 'E', 'F']) await expect(page.getByTestId('screw-' + k)).toBeVisible();
});

test('exp21(i): the whole vernier to count; a reading waits for the cross-wire', async ({
  page,
}) => {
  await openExp(page, 'exp21i');
  await skipTo(page, 'count');
  await expect(page.getByTestId('vernier-panel')).toBeVisible();
  await expect(page.getByTestId('angle-vernier')).toBeVisible();
  await skipTo(page, 'readQ');
  await expect(page.getByTestId('read-why')).toBeVisible();
  await expect(page.getByTestId('telescope-view')).toBeVisible();
  await expect(page.getByTestId('vernier-panel')).toHaveCount(0);
});

test('exp21(ii): turning the table draws the deviation trace', async ({ page }) => {
  await openExp(page, 'exp21ii');
  await skipTo(page, 'mindev');
  await page.getByTestId('place-prism').click();
  await expect(page.getByTestId('table-controls')).toBeVisible();
  // free to turn at once (T67)
  for (let i = 0; i < 3; i++) await page.getByTestId('table-cw').click();
  await expect(page.getByTestId('trace')).toBeVisible();
});

for (const id of ['exp21i', 'exp21ii'] as const) {
  test(`${id}: auto-filled run to the results and the history`, async ({ page }) => {
    await openExp(page, id, '?debug=1&seed=11');
    await skipTo(page, 'calc');
    await expect(page.getByTestId('notebook')).toBeVisible();
    await expect(page.getByTestId('nb-Q-1')).toContainText('°');
    if (id === 'exp21ii') await expect(page.getByTestId('nb-givenA')).toContainText('A =');
    await skipTo(page, 'results');
    await expect(page.getByTestId('results')).toBeVisible({ timeout: 60_000 });
    await expect(page.getByTestId('results-main')).toContainText(id === 'exp21i' ? 'A' : 'n');
    await expect(page.getByTestId('results-saved')).not.toBeEmpty();
    await page.goto('/');
    await page.getByTestId('nav-history').click();
    await expect(page.getByTestId('history-item')).toHaveCount(1);
  });
}
