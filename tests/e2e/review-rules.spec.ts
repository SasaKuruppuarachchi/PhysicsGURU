/**
 * Owner review rules, checked for every experiment on the home screen and every one of its
 * stages (see docs/EXPERIMENT_PLAYBOOK.md, "Review checklist"). A new experiment gets these
 * checks for free: it needs `?debug=1` skip-to-stage (every stage has an autoFill), the
 * `start-<id>` home card, `part:<id>` names on its apparatus and a LayoutProbe in its scene.
 */
import { expect, test, type Page } from '@playwright/test';

type Report = {
  overlaps: unknown[];
  floating: unknown[];
  belowBench: unknown[];
  unsupported: string[];
};

const clean: Report = { overlaps: [], floating: [], belowBench: [], unsupported: [] };

async function layout(page: Page): Promise<Report> {
  const read = () =>
    page.evaluate(() => {
      const r = (window as unknown as { __pgLayout: () => Report }).__pgLayout();
      return {
        overlaps: r.overlaps,
        floating: r.floating,
        belowBench: r.belowBench,
        unsupported: r.unsupported,
      };
    });
  // let moving parts settle: they glide into place frame by frame, and a busy machine draws few
  // frames, so a fault is read again for up to 6 s more before it counts
  await page.waitForTimeout(1500);
  let report = await read();
  for (let i = 0; i < 12 && JSON.stringify(report) !== JSON.stringify(clean); i++) {
    await page.waitForTimeout(500);
    report = await read();
  }
  return report;
}

async function skipTo(page: Page, id: string) {
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await page.getByTestId('debug-skip-' + id).click();
  await expect(page.getByTestId('stage-panel').or(page.getByTestId('results'))).toBeVisible();
  const close = page.getByRole('button', { name: 'debug ▾' });
  if (await close.count()) await close.click();
}

/** UI rules on the current screen: touch targets, waiting line, text sizes, no clipping. */
async function uiRules(page: Page) {
  // measure after the finite animations (a scale-in measured half-way is not the real size)
  await page.waitForFunction(
    () =>
      document
        .getAnimations()
        .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
        .every((a) => a.playState !== 'running'),
    undefined,
    { timeout: 5000 },
  );
  return page.evaluate(() => {
    const shown = (e: Element) => {
      const r = e.getBoundingClientRect();
      return (
        r.width > 0 &&
        r.height > 0 &&
        !e.closest('.debug-panel') &&
        getComputedStyle(e).visibility !== 'hidden'
      );
    };
    const name = (e: Element) =>
      (e as HTMLElement).dataset.testid || (e.textContent ?? '').trim().slice(0, 24) || e.tagName;
    const small = [...document.querySelectorAll('button, a[href], input, [role=button]')]
      .filter(shown)
      .filter((e) => {
        const r = e.getBoundingClientRect();
        // 0.05 px slack: layout rounding can give 43.99 for a 44 px box
        return r.width < 43.95 || r.height < 43.95;
      })
      // with the measured size, so that a failure says what shrank
      .map((e) => {
        const r = e.getBoundingClientRect();
        return `${name(e)} ${r.width.toFixed(1)}×${r.height.toFixed(1)}`;
      });
    // body text (paragraphs, list items) and short labels, with their own text
    const own = (e: Element) =>
      [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
    const tiny = [...document.querySelectorAll('.stage-panel *, .results *')]
      .filter(shown)
      .filter(own)
      .filter((e) => {
        const px = parseFloat(getComputedStyle(e).fontSize);
        return ['P', 'LI'].includes(e.tagName) ? px < 15 : px < 12;
      })
      .map(name);
    const panel = document.querySelector('[data-testid=stage-panel]');
    const next = document.querySelector<HTMLButtonElement>('[data-testid=next-stage]');
    const why = document.querySelector('[data-testid=next-why]')?.textContent?.trim() ?? '';
    return {
      small,
      tiny,
      clippedX: panel ? panel.scrollWidth - panel.clientWidth > 1 : false,
      silentNext: !!next && next.disabled && why.length < 3,
    };
  });
}

test('every stage of every experiment keeps the owner review rules', async ({ page }) => {
  test.setTimeout(420_000);
  // a stage that crashes leaves a blank page, which would pass every UI rule below
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?debug=1&seed=7');
  await page.getByTestId('open-lab').click();
  await expect(page.getByTestId('lab-list')).toBeVisible();
  const cards = await page
    .locator('[data-testid^="start-"]')
    .evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.testid!));
  expect(cards.length).toBeGreaterThan(0);
  for (const card of cards) {
    await page.goto('/?debug=1&seed=7');
    await page.getByTestId('open-lab').click();
    await page.getByTestId(card).click();
    await expect(page.getByTestId('stage-panel')).toBeVisible({ timeout: 20_000 });
    await page.getByRole('button', { name: 'debug ▸' }).click();
    const stages = await page
      .locator('[data-testid^="debug-skip-"]')
      .evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.testid!.slice(11)));
    await page.getByRole('button', { name: 'debug ▾' }).click();

    // set-up: the tray, then with half the items placed (one still in the tray)
    expect(await layout(page), `${card} tray`).toEqual(clean);
    const place = page.locator('[data-testid^="place-"]');
    const n = await place.count();
    for (let i = 0; i < Math.floor(n / 2); i++) await place.last().click();
    expect(await layout(page), `${card} half placed`).toEqual(clean);

    for (const id of stages) {
      if (id !== stages[0]) await skipTo(page, id);
      const where = `${card} / ${id}`;
      if (await page.getByTestId('stage-panel').count()) {
        expect(await layout(page), `${where} layout`).toEqual(clean);
      }
      const ui = await uiRules(page);
      expect(ui.small, `${where}: touch targets under 44 px`).toEqual([]);
      expect(ui.tiny, `${where}: text too small`).toEqual([]);
      expect(ui.clippedX, `${where}: panel content wider than the panel`).toBe(false);
      expect(ui.silentNext, `${where}: Next disabled without saying why`).toBe(false);
      expect(errors, `${where}: page errors`).toEqual([]);
    }
  }
});
