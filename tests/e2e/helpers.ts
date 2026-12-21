import type { Page } from '@playwright/test';

/** On a first visit a practical starts with its theory intro (never with ?debug=1): skip it. */
export async function skipTheory(page: Page): Promise<void> {
  const skip = page.getByTestId('theory-skip');
  await skip.or(page.getByTestId('stage-panel')).first().waitFor({ timeout: 30_000 });
  if (await skip.count()) await skip.click();
}
