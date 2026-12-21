import { expect, test, type Page } from '@playwright/test';

async function openExp(page: Page, query = '') {
  await page.goto('/' + query);
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp31').click();
  await expect(page.getByTestId('stage-panel')).toBeVisible({ timeout: 20_000 });
}

async function skipTo(page: Page, id: string) {
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await page.getByTestId('debug-skip-' + id).click();
  await page.getByRole('button', { name: 'debug ▾' }).click();
}

test('exp31: mercury before thermometers 1 and 2; the burner after the set-up', async ({
  page,
}) => {
  await openExp(page, '?debug=1&seed=7');
  await page.getByTestId('place-thermo12').click();
  await expect(page.getByTestId('stage-panel')).toContainText('⚠');
  await expect(page.getByTestId('place-thermo12')).toBeVisible();
  await expect(page.getByTestId('light-burner')).toBeDisabled();
  for (const id of ['tank', 'beaker', 'mercury', 'thermo12', 'thermo34'])
    await page.getByTestId('place-' + id).click();
  await page.getByTestId('light-burner').click();
  await expect(page.getByTestId('burner-lit')).toBeVisible();
});

test('exp31: the vernier scales open with the pad for D₁', async ({ page }) => {
  await openExp(page, '?debug=1&seed=7');
  await skipTo(page, 'D');
  await expect(page.getByTestId('stage-panel')).toHaveAttribute('data-stage', 'D');
  await page.getByTestId('measure-D1').click();
  await expect(page.getByTestId('vernier-zoom')).toBeVisible();
  await expect(page.getByTestId('stage-panel')).toContainText('D₁');
});

test('exp31: four thermometers with their trend, each read from its scale', async ({ page }) => {
  await openExp(page, '?debug=1&seed=7');
  await skipTo(page, 'read');
  await expect(page.getByTestId('stage-note')).toContainText('1/4');
  await expect(page.getByTestId('dashboard')).toBeVisible();
  for (const id of ['t1', 't2', 't3', 't4']) {
    await expect(page.getByTestId('gauge-' + id)).toBeVisible();
    await expect(page.getByTestId('trend-' + id)).not.toBeEmpty();
  }
  await page.getByTestId('read-t1').click();
  await expect(page.getByTestId('stage-panel')).toContainText('θ₁');
});

test('exp31: auto-filled run through four occasions, results and history', async ({ page }) => {
  await openExp(page, '?debug=1&seed=11');
  await skipTo(page, 'results');
  await expect(page.getByTestId('results')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId('results-k')).toContainText('W m⁻¹ K⁻¹');
  await expect(page.getByTestId('results-trials')).toContainText('k₄');
  await expect(page.getByTestId('results-saved')).not.toBeEmpty();
  await page.goto('/');
  await page.getByTestId('nav-history').click();
  await expect(page.getByTestId('history-item')).toHaveCount(1);
  await expect(page.getByTestId('history-item')).toContainText('W m⁻¹ K⁻¹');
});

test('exp31: notice after occasion 1; after occasion 2 the student may go to the calculation', async ({
  page,
}) => {
  await openExp(page, '?debug=1&seed=7');
  const panel = page.getByTestId('stage-panel');
  const fillAndNext = async () => {
    await page.getByRole('button', { name: 'debug ▸' }).click();
    await page.getByTestId('debug-autofill').click();
    await page.getByRole('button', { name: 'debug ▾' }).click();
    await page.getByTestId('next-stage').click();
  };
  await skipTo(page, 'm2');
  await fillAndNext();
  await expect(panel).toHaveAttribute('data-stage', 'steady');
  const notice = page.getByTestId('notice');
  await expect(notice).toContainText('Trial 1 done');
  await expect(notice).toContainText('Starting trial 2');

  await skipTo(page, 'm2'); // occasion 2
  await expect(page.getByTestId('stage-note')).toContainText('2/4');
  await fillAndNext();
  await expect(page.getByTestId('confirm')).toBeVisible();
  await expect(page.getByTestId('confirm-yes')).toContainText('Do trials 3–4');
  await page.getByTestId('confirm-no').click();
  await expect(panel).toHaveAttribute('data-stage', 'calc');
});
