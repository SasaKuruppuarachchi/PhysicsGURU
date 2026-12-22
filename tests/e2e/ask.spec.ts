/**
 * "Ask a teacher" (D77) with its real server (scripts/ask-dev.mjs, an empty database): the admin,
 * a teacher, a student and a visitor without an account, each in a browser of their own.
 */
import { expect, test, type Browser, type Page } from '@playwright/test';
import { skipTheory } from './helpers';

const URL = 'http://localhost:4321';
const PASS = 'a long password';
/** ASK_SHOTS=<folder>: keep pictures of each screen, to look at. */
const SHOTS = process.env.ASK_SHOTS;
const SIZES = [
  [360, 640],
  [412, 860],
  [760, 380],
] as const;

async function open(browser: Browser, query = '?ask=1'): Promise<Page> {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 860 }, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto(`${URL}/${query}`);
  await page.getByTestId('open-ask').click();
  await expect(page.getByTestId('ask-screen')).toBeVisible();
  return page;
}

/** At three sizes: targets of 44 px, text of 15 px, nothing wider than the screen. */
async function look(page: Page, name: string, root = '.ask-screen'): Promise<void> {
  const before = page.viewportSize()!;
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    const bad = await page.locator(root).evaluate((el) => {
      const seen = (e: Element) => e.getBoundingClientRect().width > 0;
      const name = (e: Element) => `${e.tagName} ${e.textContent?.slice(0, 30)}`;
      return {
        small: [
          ...el.querySelectorAll(
            'button, a, select, textarea, summary, input:not([type=checkbox])',
          ),
        ]
          .filter(seen)
          .filter((e) => {
            const r = e.getBoundingClientRect();
            return r.width < 43.9 || r.height < 43.9;
          })
          .map(name),
        tiny: [...el.querySelectorAll('p, span, strong, label, h1, h2, h3, li, button')]
          .filter((e) => seen(e) && e.textContent?.trim())
          .filter((e) => parseFloat(getComputedStyle(e).fontSize) < 15)
          .map(name),
        wide: [...el.querySelectorAll('*')]
          .filter((e) => seen(e) && e.getBoundingClientRect().right > innerWidth + 1)
          .map(name),
      };
    });
    expect(bad, `${name} at ${width}x${height}`).toEqual({ small: [], tiny: [], wide: [] });
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${width}.png` });
    if (SHOTS && width === 412 && root === '.ask-screen')
      await page.screenshot({ path: `${SHOTS}/${name}-full.png`, fullPage: true });
  }
  await page.setViewportSize(before);
}

async function openLab(page: Page, query = '?ask=1'): Promise<void> {
  await page.goto(`${URL}/${query}`);
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp26').click();
  await skipTheory(page);
}

test('a question goes from a student through the teacher to everybody', async ({ browser }) => {
  // the owner makes the admin account
  const admin = await open(browser, '?ask=setup');
  await admin.getByTestId('ask-code').fill('setup');
  await admin.getByTestId('ask-username').fill('owner');
  await admin.getByTestId('ask-password').fill(PASS);
  await admin.getByTestId('ask-submit').click();
  await expect(admin.getByTestId('ask-me')).toHaveText('owner');

  // a teacher applies and can do nothing yet
  const teacher = await open(browser);
  await look(teacher, 'signed-out');
  await teacher.getByTestId('ask-form-teacher').click();
  await teacher.getByTestId('ask-full-name').fill('K. Perera');
  await teacher.getByTestId('ask-school').fill('Central College');
  await teacher.getByTestId('ask-contact').fill('school office');
  await teacher.getByTestId('ask-username').fill('perera');
  await teacher.getByTestId('ask-password').fill(PASS);
  await look(teacher, 'teacher-form');
  await teacher.getByTestId('ask-submit').click();
  await expect(teacher.getByTestId('ask-pending')).toBeVisible();

  // the admin accepts, and is asked once more first
  await admin.reload();
  await admin.getByTestId('open-ask').click();
  await look(admin, 'admin');
  await admin.getByTestId('ask-teacher-accept').click();
  await admin.getByTestId('ask-teacher-accept-yes').click();
  await expect(admin.getByTestId('ask-teacher-block')).toBeVisible();
  await teacher.reload();
  await teacher.getByTestId('open-ask').click();
  const code = await teacher.getByTestId('ask-class-code').innerText();

  // the student meets the board in the middle of a practical, and joins without leaving it
  const student = await (
    await browser.newContext({ viewport: { width: 412, height: 860 }, hasTouch: true })
  ).newPage();
  await openLab(student);
  await student.getByTestId('ask-open').click();
  await student.getByTestId('ask-form-join').click();
  await student.getByTestId('ask-code').fill(code);
  await student.getByTestId('ask-username').fill('නිමාලි');
  await student.getByTestId('ask-pin').fill('402918');
  await expect(student.getByTestId('ask-submit')).toBeDisabled(); // the age is not chosen
  await student.getByTestId('ask-under16').click();
  await look(student, 'sheet-join', '.ask-sheet');
  await student.getByTestId('ask-submit').click();
  await expect(student.getByTestId('ask-gate')).toContainText('K. Perera');

  // under 16: the teacher must confirm the consent first
  await teacher.reload();
  await teacher.getByTestId('open-ask').click();
  await expect(teacher.getByTestId('ask-accept')).toBeDisabled();
  await teacher.getByTestId('ask-consent').check();
  await look(teacher, 'teacher-students');
  await teacher.getByTestId('ask-accept').click();
  await expect(teacher.getByTestId('ask-reset')).toBeVisible();

  // now the student can ask; a phone number is refused while typing
  await openLab(student);
  await student.getByTestId('ask-open').click();
  await student.getByTestId('ask-text').fill('Call me on 077 123 4567 about this');
  await expect(student.getByTestId('ask-error')).toBeVisible();
  await expect(student.getByTestId('ask-submit')).toBeDisabled();
  await student.getByTestId('ask-text').fill('Why must the water boil first?');
  await look(student, 'sheet-ask', '.ask-sheet');
  await student.getByTestId('ask-submit').click();
  await expect(student.getByTestId('ask-sent')).toBeVisible();

  // nobody else sees it yet
  const visitor = await open(browser);
  await visitor.getByTestId('ask-pick').selectOption('exp26');
  await expect(visitor.getByTestId('ask-board')).toBeVisible();
  await expect(visitor.getByTestId('ask-item')).toHaveCount(0);

  // the teacher answers and publishes
  await teacher.reload();
  await teacher.getByTestId('open-ask').click();
  await expect(teacher.getByTestId('ask-queue-item')).toContainText('නිමාලි');
  await teacher.getByTestId('ask-answer').fill('So that the solid reaches a steady temperature.');
  await look(teacher, 'teacher-queue');
  await teacher.getByTestId('ask-queue-item').getByTestId('ask-submit').click();
  await expect(teacher.getByTestId('ask-edit')).toBeVisible();

  // the student finds the answer under "My questions"
  await student.goto(`${URL}/?ask=1`);
  await student.getByTestId('open-ask').click();
  await expect(student.getByTestId('ask-mine')).toContainText('steady temperature');
  await look(student, 'student');

  // the visitor reads it at the step, without the name; it is still there offline
  await openLab(visitor);
  await visitor.getByTestId('ask-open').click();
  const item = visitor.getByTestId('ask-item');
  await expect(item).toContainText('steady temperature');
  await expect(visitor.getByTestId('ask-sheet')).not.toContainText('නිමාලි');
  await expect(visitor.getByTestId('ask-vote')).toHaveCount(0);
  await look(visitor, 'sheet-visitor', '.ask-sheet');
  await visitor.getByTestId('ask-close').click();
  await visitor.context().setOffline(true);
  await visitor.getByTestId('ask-open').click();
  await expect(item).toContainText('steady temperature');
  await visitor.context().setOffline(false);
  await visitor.getByTestId('ask-close').click();

  // anybody's report takes it down until an adult has looked at it
  await visitor.getByTestId('ask-open').click();
  await visitor.getByTestId('ask-report').click();
  await visitor.getByTestId('ask-report-unsafe').click();
  await visitor.getByTestId('ask-close').click();
  await visitor.getByTestId('ask-open').click();
  await expect(visitor.getByTestId('ask-board')).toBeVisible();
  await expect(item).toHaveCount(0);
  await admin.reload();
  await admin.getByTestId('open-ask').click();
  await admin.getByTestId('ask-keep').click();
  await expect(admin.getByTestId('ask-keep')).toHaveCount(0);
  await look(admin, 'admin-after');
});

test('without an account every practical opens, and nothing is sent anywhere', async ({ page }) => {
  const calls: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/api/')) calls.push(r.url());
  });
  // the switch on: the lab is the same, and the board is asked for only when it is opened
  await openLab(page);
  await expect(page.getByTestId('stage-panel')).toBeVisible();
  await expect(page.getByTestId('ask-open')).toBeVisible();
  expect(calls).toEqual([]);
  await page.getByTestId('ask-open').click();
  await expect(page.getByTestId('ask-open-to-all')).toBeVisible();
  // the switch off (how the app is now): no door, no button
  await page.goto(`${URL}/`);
  await expect(page.getByTestId('open-ask')).toHaveCount(0);
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp26').click();
  await expect(page.getByTestId('stage-panel')).toBeVisible();
  await expect(page.getByTestId('ask-open')).toHaveCount(0);
});
