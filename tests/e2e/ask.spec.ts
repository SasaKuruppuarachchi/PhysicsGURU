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

/** The admin's dashboard, loaded again, at one of its tabs. */
async function dashboard(admin: Page, tab: string): Promise<void> {
  await admin.goto(`${URL}/?ask=1`);
  await admin.getByTestId('open-ask').click();
  await admin.getByTestId(`ask-tab-${tab}`).click();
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
  await expect(admin.getByTestId('ask-tab-overview')).toBeInViewport();
  // from now on this device keeps the door, without ?ask=1, and the settings say who is signed in
  await admin.goto(`${URL}/`);
  await expect(admin.getByTestId('open-ask')).toContainText('Admin dashboard');
  if (SHOTS) await admin.screenshot({ path: `${SHOTS}/admin-home.png` });
  await admin.getByTestId('nav-settings').click();
  await expect(admin.getByTestId('account-type')).toHaveAttribute('data-type', 'admin');
  await look(admin, 'settings-admin', '[data-testid=account-settings]');
  await admin.getByTestId('account-open').click();
  await expect(admin.getByTestId('ask-tab-overview')).toBeVisible();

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
  await dashboard(admin, 'overview');
  await expect(admin.getByTestId('ask-todo').getByRole('button')).toHaveCount(1);
  await look(admin, 'admin');
  await dashboard(admin, 'teachers');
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
  // under 16: the class code is not enough
  await student.getByTestId('ask-under16').click();
  await look(student, 'sheet-join', '.ask-sheet');
  await student.getByTestId('ask-submit').click();
  await expect(student.getByTestId('ask-error')).toBeVisible();
  // the teacher makes an invite once the parent's letter is there
  await expect(teacher.getByTestId('ask-invite-new')).toBeDisabled();
  await teacher.getByTestId('ask-consent').check();
  await teacher.getByTestId('ask-invite-new').click();
  await expect(teacher.getByTestId('ask-invite')).toBeVisible();
  await look(teacher, 'teacher-invite');
  await student.getByTestId('ask-code').fill(await teacher.getByTestId('ask-invite').innerText());
  await student.getByTestId('ask-submit').click();
  await expect(student.getByTestId('ask-gate')).toHaveCount(0);
  await expect(student.getByTestId('ask-text')).toBeVisible();

  // 16 or older: the class code, and the teacher accepts
  const older = await open(browser);
  await older.getByTestId('ask-form-join').click();
  await older.getByTestId('ask-over16').click();
  await older.getByTestId('ask-code').fill(code);
  await older.getByTestId('ask-username').fill('ruwan');
  await older.getByTestId('ask-pin').fill('593024');
  await older.getByTestId('ask-submit').click();
  await expect(older.getByTestId('ask-my-class')).toContainText('K. Perera');
  await teacher.reload();
  await teacher.getByTestId('open-ask').click();
  await expect(teacher.getByTestId('ask-invite')).toHaveCount(0); // used
  await look(teacher, 'teacher-students');
  await teacher.getByTestId('ask-accept').click();
  await expect(teacher.getByTestId('ask-reset')).toHaveCount(2);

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
  await dashboard(admin, 'questions');
  await admin.getByTestId('ask-keep').click();
  await expect(admin.getByTestId('ask-keep')).toHaveCount(0);
  await admin.getByTestId('ask-tab-teachers').click();
  await look(admin, 'admin-teachers');

  // asking closed for everybody: the student can only read, until it is opened again
  await admin.getByTestId('ask-tab-overview').click();
  await expect(admin.getByTestId('ask-total-answered')).toContainText('1');
  await admin.getByTestId('ask-pause').click();
  await admin.getByTestId('ask-pause-yes').click();
  await expect(admin.getByTestId('ask-reopen')).toBeVisible();
  await look(admin, 'admin-overview');
  await openLab(student);
  await student.getByTestId('ask-open').click();
  await expect(student.getByTestId('ask-paused')).toBeVisible();
  await expect(student.getByTestId('ask-item')).toHaveCount(1);
  await admin.getByTestId('ask-reopen').click();
  await expect(admin.getByTestId('ask-pause')).toBeVisible();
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
  // the switch off (how the app is now): no door, no button; signing in is in the settings
  const before = calls.length;
  await page.goto(`${URL}/`);
  await expect(page.getByTestId('open-ask')).toHaveCount(0);
  await page.getByTestId('nav-settings').click();
  await expect(page.getByTestId('account-type')).toHaveAttribute('data-type', 'guest');
  expect(calls.length).toBe(before); // asked nothing from the network
  await page.goto(`${URL}/`);
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp26').click();
  await expect(page.getByTestId('stage-panel')).toBeVisible();
  await expect(page.getByTestId('ask-open')).toHaveCount(0);
});

test('signing in from the settings, at the plain address, opens the dashboard', async ({
  browser,
}) => {
  const page = await (
    await browser.newContext({ viewport: { width: 412, height: 860 }, hasTouch: true })
  ).newPage();
  await page.goto(`${URL}/?ask=setup`);
  await page.request.post(`${URL}/api/ask/setup`, {
    data: { code: 'setup', username: 'owner', password: PASS },
  });
  await page.context().clearCookies();
  // the setup page has a way to sign in too
  await page.getByTestId('open-ask').click();
  await page.getByTestId('ask-setup-login').click();
  await expect(page.getByTestId('ask-secret')).toBeVisible();

  await page.goto(`${URL}/`);
  await expect(page.getByTestId('open-ask')).toHaveCount(0);
  await page.getByTestId('nav-settings').click();
  await page.getByTestId('account-sign-in').click();
  await page.getByTestId('ask-form-login').click();
  await page.getByTestId('ask-username').fill('owner');
  await page.getByTestId('ask-secret').fill(PASS);
  await page.getByTestId('ask-submit').click();
  await expect(page.getByTestId('ask-tab-students')).toBeVisible();
  // back, without a reload: the settings know, and home has the door
  await page.goBack();
  await expect(page.getByTestId('account-type')).toHaveAttribute('data-type', 'admin');
  await page.goBack();
  await expect(page.getByTestId('open-ask')).toContainText('Admin dashboard');
});

/** An account made without clicking through its form (the first test does that). */
async function post(page: Page, path: string, data: object): Promise<void> {
  await page.request.post(`${URL}/api/ask/${path}`, { data });
}

test('a teacher the admin allows accepts a new teacher', async ({ browser }) => {
  const admin = await open(browser);
  await post(admin, 'setup', { code: 'setup', username: 'owner', password: PASS });
  await post(admin, 'login', { username: 'owner', secret: PASS });
  const apply = async (username: string, fullName: string) => {
    const page = await open(browser);
    await post(page, 'signup/teacher', {
      username,
      password: PASS,
      fullName,
      school: 'Central College',
      contact: 'school office',
    });
    return page;
  };
  const helper = await apply('fernando', 'M. Fernando');
  await dashboard(admin, 'teachers');
  const row = admin.getByTestId('ask-teacher').filter({ hasText: 'fernando' });
  await row.getByTestId('ask-teacher-accept').click();
  await row.getByTestId('ask-teacher-accept-yes').click();
  await row.getByTestId('ask-teacher-allow').click();
  await look(admin, 'admin-allow');
  await row.getByTestId('ask-teacher-allow-yes').click();
  await expect(row.getByTestId('ask-can-accept')).toBeVisible();

  const newcomer = await apply('dias', 'R. Dias');
  await helper.reload();
  await helper.getByTestId('open-ask').click();
  await expect(helper.getByTestId('account-can-accept')).toBeVisible();
  const item = helper.getByTestId('ask-applicant').filter({ hasText: 'R. Dias' });
  await expect(item).toContainText('Central College');
  await look(helper, 'teacher-applicants');
  await item.getByTestId('ask-teacher-accept').click();
  await item.getByTestId('ask-teacher-accept-yes').click();
  await expect(item).toHaveCount(0);
  await newcomer.reload();
  await newcomer.getByTestId('open-ask').click();
  await expect(newcomer.getByTestId('ask-class-code')).toBeVisible();
  await expect(newcomer.getByTestId('ask-applicants')).toHaveCount(0);

  // the admin takes the right back
  await dashboard(admin, 'teachers');
  await row.getByTestId('ask-teacher-disallow').click();
  await expect(row.getByTestId('ask-teacher-allow')).toBeVisible();
  await helper.reload();
  await helper.getByTestId('open-ask').click();
  await expect(helper.getByTestId('ask-class-code')).toBeVisible();
  await expect(helper.getByTestId('ask-applicants')).toHaveCount(0);
});

test('a student shares results by choice, and reads the teacher’s feedback before the scores', async ({
  browser,
}) => {
  const admin = await open(browser);
  await post(admin, 'setup', { code: 'setup', username: 'owner', password: PASS });
  await post(admin, 'login', { username: 'owner', secret: PASS });
  const teacher = await open(browser);
  await post(teacher, 'signup/teacher', {
    username: 'silva',
    password: PASS,
    fullName: 'S. Silva',
    school: 'Central College',
    contact: 'school office',
  });
  await dashboard(admin, 'teachers');
  const row = admin.getByTestId('ask-teacher').filter({ hasText: 'silva' });
  await row.getByTestId('ask-teacher-accept').click();
  await row.getByTestId('ask-teacher-accept-yes').click();
  await expect(row.getByTestId('ask-teacher-block')).toBeVisible();
  await teacher.reload();
  await teacher.getByTestId('open-ask').click();
  const code = await teacher.getByTestId('ask-class-code').innerText();

  // without an account: a finished practical gives the student their own skills page
  const student = await (
    await browser.newContext({ viewport: { width: 412, height: 860 }, hasTouch: true })
  ).newPage();
  const shared: string[] = [];
  student.on('request', (r) => {
    if (r.url().endsWith('/api/ask/results')) shared.push(r.postData() ?? '');
  });
  const finish = async () => {
    await student.goto(`${URL}/?ask=1&debug=1&seed=7`);
    await student.getByTestId('open-lab').click();
    await student.getByTestId('start-exp26').click();
    await student.getByRole('button', { name: 'debug ▸' }).click();
    await student.getByTestId('debug-skip-results').click();
    await expect(student.getByTestId('results-saved')).not.toBeEmpty({ timeout: 60_000 });
  };
  const results = async () => {
    await student.goto(`${URL}/?ask=1`);
    await student.getByTestId('home-xp').click();
  };
  await finish();
  // an earlier, weaker day
  await student.evaluate(
    () =>
      new Promise<void>((done, fail) => {
        const req = indexedDB.open('physicsguru');
        req.onerror = () => fail(req.error);
        req.onsuccess = () => {
          const s = req.result.transaction('attempts', 'readwrite').objectStore('attempts');
          const all = s.getAll();
          all.onsuccess = () => {
            const at = new Date(Date.now() - 3 * 86_400_000).toISOString();
            const old = {
              ...all.result[0],
              id: 'an-earlier-day',
              startedAt: at,
              finishedAt: at,
              scores: { procedure: 0.5, readings: 0.2, graph: 0.5, calculation: 0.95, viva: 0.6 },
            };
            s.put(old).onsuccess = () => done();
          };
        };
      }),
  );
  await results();
  await expect(student.getByTestId('skill-readings')).toHaveAttribute('data-level', 'secure');
  await expect(student.getByTestId('skill-readings')).toContainText('▲');
  await expect(student.getByTestId('skill-next')).toBeVisible();
  await look(student, 'skills', '.skills');
  if (SHOTS) await student.screenshot({ path: `${SHOTS}/skills-full.png`, fullPage: true });

  // in the class, but nothing is shared before the student says so
  await post(student, 'signup/student', {
    code,
    username: 'Kasun',
    pin: '402918',
    under16: false,
  });
  await teacher.reload();
  await teacher.getByTestId('open-ask').click();
  await teacher.getByTestId('ask-accept').click();
  await expect(teacher.getByTestId('ask-see')).toBeVisible();
  await finish();
  await student.goto(`${URL}/?ask=1`);
  await student.getByTestId('open-ask').click();
  await expect(student.getByTestId('ask-sharing')).toBeVisible();
  expect(shared).toEqual([]);
  await look(student, 'student-sharing');

  // sharing from now on: the next practical goes by itself, the earlier ones do not
  await student.getByTestId('ask-share-on').click();
  await expect(student.getByTestId('ask-share-off')).toBeVisible();
  await finish();
  await expect.poll(() => shared.length).toBe(1);
  expect(JSON.parse(shared[0]!).results).toHaveLength(1);
  expect(shared[0]).not.toContain('an-earlier-day');

  // the teacher sees the levels and writes
  await teacher.reload();
  await teacher.getByTestId('open-ask').click();
  await teacher.getByTestId('ask-see').click();
  await expect(teacher.getByTestId('ask-progress').getByTestId('skills')).toBeVisible();
  await expect(teacher.getByTestId('ask-submit')).toBeDisabled();
  await teacher.getByTestId('ask-fb-good').fill('You read the thermometer with care.');
  await teacher.getByTestId('ask-fb-next').fill('Do the next one in exam mode.');
  await look(teacher, 'teacher-progress');
  await teacher.getByTestId('ask-submit').click();
  await expect(teacher.getByTestId('ask-fb-good')).toHaveValue('');

  // the admin reads the same, and writes nothing
  await dashboard(admin, 'students');
  const line = admin.getByTestId('ask-admin-student').filter({ hasText: 'Kasun' });
  await expect(line).toContainText('S. Silva');
  await expect(admin.getByTestId('ask-practical')).toHaveCount(1);
  await line.getByTestId('ask-see').click();
  await expect(line.getByTestId('skills')).toBeVisible();
  await expect(line.getByTestId('ask-fb-good')).toHaveCount(0);
  await look(admin, 'admin-students');

  // on "My results" the words stand above the levels
  await results();
  const words = student.getByTestId('ask-feedback');
  await expect(words).toContainText('exam mode');
  const top = async (id: string) => (await student.getByTestId(id).boundingBox())!.y;
  expect(await top('ask-feedback')).toBeLessThan(await top('skills'));
  if (SHOTS) await student.screenshot({ path: `${SHOTS}/results-full.png`, fullPage: true });
  await words.getByTestId('ask-fb-report').click();
  await words.getByTestId('ask-fb-report-yes').click();
  await expect(words).toContainText('⚑');
  await dashboard(admin, 'feedback');
  await expect(admin.getByTestId('ask-admin-feedback')).toContainText('⚑');
  await look(admin, 'admin-feedback');

  // switched off: the teacher's copy is gone, the student's own page is not
  await student.goto(`${URL}/?ask=1`);
  await student.getByTestId('open-ask').click();
  await student.getByTestId('ask-share-off').click();
  await student.getByTestId('ask-share-off-yes').click();
  await expect(student.getByTestId('ask-share-on')).toBeVisible();
  await teacher.reload();
  await teacher.getByTestId('open-ask').click();
  await teacher.getByTestId('ask-see').click();
  await expect(teacher.getByTestId('ask-progress')).toBeVisible();
  await expect(teacher.getByTestId('skills')).toHaveCount(0);
  await results();
  await expect(student.getByTestId('skills')).toBeVisible();

  // signing out in the settings: a guest again
  await student.goto(`${URL}/`);
  await student.getByTestId('nav-settings').click();
  await expect(student.getByTestId('account-type')).toHaveAttribute('data-type', 'student');
  await student.getByTestId('ask-logout').click();
  await expect(student.getByTestId('account-type')).toHaveAttribute('data-type', 'guest');
  await look(student, 'settings-guest', '[data-testid=account-settings]');
});
