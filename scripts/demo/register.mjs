/**
 * Two short captioned videos: how a teacher and how a student makes an account (D90, D92). The real
 * app and server on this computer, with made-up people. No sound; captions in Sinhala and English.
 *
 *   pnpm build && node scripts/ask-dev.mjs --memory --port 4330     (a new, empty server each time)
 *   node scripts/demo/register.mjs <out-dir> [base-url=http://localhost:4330]
 *
 * Every picture is a screenshot at twice the size (sharp small letters), shown as long as a caption
 * needs; GStreamer makes the MP4 (jpegdec, x264enc, mp4mux).
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const [out, base = 'http://localhost:4330'] = process.argv.slice(2);
if (!out) throw new Error('usage: node scripts/demo/register.mjs <out-dir> [base-url]');
const SITE = 'physicsguru.pages.dev';
const FPS = 10;
const PASS = 'a long password';

const b = await chromium.launch();

/** One phone being filmed: its pictures are numbered files, 1/FPS s each. */
async function film(name) {
  const dir = join(out, name);
  mkdirSync(dir, { recursive: true });
  const ctx = await b.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  let n = 0;
  const file = (i) => join(dir, `${String(i).padStart(5, '0')}.jpg`);
  const hold = async (s) => {
    const first = n;
    await p.screenshot({ path: file(n++), type: 'jpeg', quality: 92 });
    for (let i = 1; i < Math.round(s * FPS); i++) copyFileSync(file(first), file(n++));
  };
  const open = async () => {
    await p.goto(`${base}/`);
    await p.getByTestId('nav-settings').waitFor();
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(800);
    await p.addStyleTag({
      content: `
      body { padding-bottom: 230px !important; }
      /* they come and go over the words */
      .toast, .fb-open { display: none !important; }
      #film { position: fixed; inset: 0; z-index: 9999; pointer-events: none; font: inherit; }
      #film .say { position: absolute; left: 0; right: 0; bottom: 0; padding: 14px 18px 18px;
        background: #0b1f2a; color: #fff; border-top: 4px solid #ffcf5c; }
      #film .say.top { top: 0; bottom: auto; border-top: 0; border-bottom: 4px solid #ffcf5c; }
      #film .say b { display: block; font-size: 19px; line-height: 1.5; font-weight: 700; }
      #film .say i { display: block; margin-top: 4px; font-style: normal; font-size: 15px;
        line-height: 1.4; color: #cfe3ea; }
      #film .title { position: absolute; inset: 0; display: flex; flex-direction: column;
        justify-content: center; gap: 18px; padding: 28px; background: #0b1f2a; color: #fff; }
      #film .title h1 { margin: 0; font-size: 30px; line-height: 1.4; color: #ffcf5c; }
      #film .title p { margin: 0; font-size: 19px; line-height: 1.55; white-space: pre-line; }
      #film .title p.en { font-size: 16px; color: #cfe3ea; }
      #film .ring { box-sizing: border-box; position: absolute; border: 4px solid #e4572e; border-radius: 14px; }
      #film .tap { position: absolute; width: 46px; height: 46px; margin: -23px; border-radius: 50%;
        background: rgb(228 87 46 / 55%); border: 3px solid #fff; }`,
    });
  };
  const draw = (html) =>
    p.evaluate((h) => {
      let el = document.getElementById('film');
      if (!el) {
        el = document.createElement('div');
        el.id = 'film';
        document.body.append(el);
      }
      el.innerHTML = h;
    }, html);
  let words = '';
  const card = async (title, si, en, s) => {
    await draw(`<div class="title"><h1>${title}</h1><p>${si}</p><p class="en">${en}</p></div>`);
    await hold(s);
  };
  /** a caption over the screen as it is */
  const say = async (si, en, s = 4, top = false) => {
    words = `<div class="say${top ? ' top' : ''}"><b>${si}</b><i>${en}</i></div>`;
    await draw(words);
    if (s) await hold(s);
  };
  /** bring it above the caption, in small steps; then where it is */
  const show = async (loc, top) => {
    await loc.waitFor();
    if (top) return await loc.boundingBox();
    const box = await loc.boundingBox();
    const by = await p.evaluate(
      ({ y, h }) => {
        const free = innerHeight - (document.querySelector('#film .say')?.clientHeight ?? 0);
        if (y > 70 && y + h < free - 20) return 0;
        const want = y - Math.max(80, (free - h) / 2);
        return Math.max(-scrollY, want);
      },
      { y: box.y, h: box.height },
    );
    if (Math.abs(by) > 4)
      for (let i = 0; i < 7; i++) {
        await p.evaluate((d) => window.scrollBy(0, d), by / 7);
        await hold(1 / FPS);
      }
    return await loc.boundingBox();
  };
  const ring = (r) =>
    `<div class="ring" style="left:${r.x - 6}px;top:${r.y - 6}px;width:${r.width + 12}px;height:${r.height + 12}px"></div>`;
  /** point at something, long enough to read the caption */
  const point = async (loc, si, en, s = 4, top = false) => {
    await say(si, en, 0, top);
    const r = await show(loc, top);
    await draw(words + ring(r));
    await hold(s);
  };
  const tap = async (loc, si, en, s = 3.5, top = false) => {
    await point(loc, si, en, s, top);
    const r = await loc.boundingBox();
    await draw(
      `${words}${ring(r)}<div class="tap" style="left:${r.x + r.width / 2}px;top:${r.y + r.height / 2}px"></div>`,
    );
    await hold(0.5);
    await draw(words);
    await loc.click();
    await p.waitForTimeout(700);
    await hold(1);
  };
  const type = async (id, text, si, en, s = 3) => {
    const loc = p.getByTestId(id);
    await point(loc, si, en, s);
    await loc.click();
    for (const ch of text) {
      await loc.pressSequentially(ch);
      await hold(1 / FPS);
    }
    await hold(0.8);
  };
  const end = () => {
    const mp4 = join(out, `${name}.mp4`);
    execFileSync('gst-launch-1.0', [
      ...`-q multifilesrc location=${join(dir, '%05d.jpg')} caps=image/jpeg,framerate=${FPS}/1`.split(
        ' ',
      ),
      ...'! jpegdec ! videoconvert ! video/x-raw,format=I420'.split(' '),
      ...'! x264enc speed-preset=slow bitrate=900 key-int-max=50 ! video/x-h264,profile=main'.split(
        ' ',
      ),
      ...`! mp4mux faststart=true ! filesink location=${mp4}`.split(' '),
    ]);
    console.log(mp4, `${(n / FPS).toFixed(0)} s`);
    return ctx.close();
  };
  return { p, hold, open, card, say, show, point, tap, type, end, id: (x) => p.getByTestId(x) };
}

const api = async (ctx, path, data) => {
  const url = `${base}/api/ask/${path}`;
  const r = data ? await ctx.request.post(url, { data }) : await ctx.request.get(url);
  if (!r.ok()) throw new Error(`${path}: ${r.status()} ${await r.text()}`);
  return r.json();
};
/** the first steps are the same for everybody */
async function toAccount(f) {
  await f.say(
    `Phone එකේ browser එකෙන් ${SITE} විවෘත කරන්න.`,
    `Open ${SITE} in the browser of your phone.`,
    5,
  );
  await f.tap(
    f.id('nav-settings'),
    'පහළ ඇති Settings ඔබන්න.',
    'Tap Settings at the bottom.',
    4,
    true,
  );
  await f.tap(
    f.id('account-sign-in'),
    'Account යටතේ “Sign in or join a class” ඔබන්න.',
    'Under Account, tap “Sign in or join a class”.',
    4,
  );
}

// ---- the teacher ----

const admin = await b.newContext();
await api(admin, 'setup', { code: 'setup', username: 'owner', password: PASS });

const t = await film('register-teacher');
await t.open();
await t.card(
  'Teacher කෙනෙක් ලෙස register වන්නේ කෙසේද?',
  'විනාඩි දෙකක් පමණ යයි.\nඔබට අවශ්‍ය වන්නේ phone එකක් හෝ computer එකක් පමණයි.',
  'How to register as a teacher.\nIt takes about two minutes, on a phone or a computer.',
  6,
);
await toAccount(t);
await t.tap(t.id('ask-form-teacher'), '“I am a teacher” තෝරන්න.', 'Choose “I am a teacher”.');
await t.type(
  'ask-full-name',
  'S. Perera',
  'ඔබේ සම්පූර්ණ නම යොදන්න. එය ඔබේ students ලාට පෙනේ.',
  'Your full name. Your students see it.',
  4,
);
await t.type(
  'ask-school',
  'Sample College',
  'ඔබ උගන්වන පාසල හෝ ආයතනය.',
  'The school or institute where you teach.',
);
await t.type(
  'ask-contact',
  'perera@example.com',
  'ඔබ කවුදැයි තහවුරු කරගැනීමට phone number එකක් හෝ email එකක්. Admin ට පමණක් පෙනේ.',
  'A phone number or email, so that we can check who you are. Only the admin sees it.',
  5,
);
await t.type('ask-username', 'perera', 'Sign in වීමට username එකක්.', 'A username for signing in.');
await t.type(
  'ask-password',
  PASS,
  'අවම වශයෙන් අකුරු 10 ක password එකක්. එය කිසිවෙකුට දෙන්න එපා.',
  'A password of 10 characters or more. Do not give it to anybody.',
  4,
);
await t.tap(t.id('ask-submit'), 'දැන් Apply ඔබන්න.', 'Now tap Apply.', 3);
await t.point(
  t.id('ask-pending'),
  'ඔබේ අයදුම්පත යැවිණි. Admin පරීක්ෂා කර අනුමත කරන තෙක් සිටින්න.',
  'Your application is sent. Wait until the admin has checked and accepted it.',
  6,
);
const [asked] = (await api(admin, 'admin')).teachers;
await api(admin, 'teacher/set', { id: asked.id, to: 'accept' });
await t.card(
  'Admin ඔබව අනුමත කළ පසු',
  `${SITE} නැවත විවෘත කරන්න.\nඔබේ class එක සූදානම්.`,
  `After the admin has accepted you, open ${SITE} again. Your class is ready.`,
  6,
);
await t.open();
await t.tap(
  t.id('open-ask'),
  'දැන් home screen එකේ “Ask a teacher” පෙනේ. එය ඔබන්න.',
  '“Ask a teacher” is now on the home screen. Tap it.',
  4,
);
await t.id('ask-class-code').waitFor();
await t.point(
  t.id('ask-class-code'),
  'මේ ඔබේ class code එකයි. එය class එකේදී ඔබේ students ලාට දෙන්න.',
  'This is your class code. Give it to your students in class.',
  6,
);
const { code } = await api(t.p.context(), 'teacher');

// ---- the student (filmed while the teacher waits) ----

const s = await film('register-student');
await s.open();
await s.card(
  'Student කෙනෙක් ලෙස register වන්නේ කෙසේද?',
  'පරීක්ෂණ කිරීමට account එකක් අවශ්‍ය නැත. Account එක අවශ්‍ය වන්නේ teacher ගෙන් ප්‍රශ්න ඇසීමට සහ results share කිරීමට පමණි.\n\nපළමුව teacher ගෙන් class code එක ලබාගන්න.',
  'How to register as a student.\nYou can do every practical without an account. You need one only to ask your teacher questions and to share results.\nFirst, get the class code from your teacher.',
  11,
);
await toAccount(s);
await s.tap(s.id('ask-form-join'), '“Join a class” තෝරන්න.', 'Choose “Join a class”.');
await s.tap(
  s.id('ask-under16'),
  'වයස 16 ට අඩු නම් මෙය තෝරන්න.',
  'If you are under 16, choose this.',
  3.5,
);
await s.point(
  s.id('ask-code'),
  'එවිට invite code එකක් අවශ්‍යයි. පළමුව දෙමාපියන්ගේ එකඟතා ලිපියක් teacher ට දෙන්න. ඉන්පසු teacher ඔබට code එක දෙයි.',
  'Then you need an invite code. First give your teacher a letter of consent from a parent. Your teacher then gives you the code.',
  9,
);
await s.tap(
  s.id('ask-over16'),
  'වයස 16 හෝ ඊට වැඩි නම් මෙය තෝරන්න.',
  'If you are 16 or older, choose this.',
  3.5,
);
await s.type(
  'ask-code',
  `${code.slice(0, 3)}-${code.slice(3)}`,
  'Teacher දුන් class code එක යොදන්න.',
  'Enter the class code from your teacher.',
);
await s.type(
  'ask-username',
  'nimali26',
  'Username එකක් තෝරන්න. ඔබේ සම්පූර්ණ නම යොදන්න එපා.',
  'Choose a username. Do not use your full name.',
  4,
);
await s.type(
  'ask-pin',
  '402918',
  'ඉලක්කම් 6 ක PIN එකක් තෝරන්න. මතක තබාගන්න, කිසිවෙකුට කියන්න එපා.',
  'Choose a PIN of 6 digits. Remember it, and tell nobody.',
  4.5,
);
await s.tap(s.id('ask-submit'), 'දැන් “Join a class” ඔබන්න.', 'Now tap “Join a class”.', 3);
await s.point(
  s.id('ask-my-class'),
  'Teacher ඔබව භාරගන්නා තෙක් සිටින්න. ඔබේ username එක teacher ට මුහුණට මුහුණ කියන්න.',
  'Wait until your teacher accepts you. Tell your teacher your username in person.',
  7,
);

// ---- the teacher accepts ----

await t.p.reload();
await t.open();
await t.id('open-ask').click();
await t.id('ask-accept').waitFor();
await t.p.waitForTimeout(500);
const row = t.id('ask-student');
await t.point(
  row,
  'Student කෙනෙක් code එක යෙදූ විට මෙහි පෙනේ. එම username එක කාගේදැයි class එකේදී අසන්න.',
  'A student who used the code appears here. Ask in class whose username it is.',
  6,
);
await t.tap(
  t.id('ask-accept'),
  'ඔබ දන්නා students ලා පමණක් Accept කරන්න.',
  'Accept only students you know.',
  4,
);
await t.point(
  t.id('ask-consent'),
  'වයස 16 ට අඩු student කෙනෙකු නම්, පළමුව දෙමාපියන්ගේ ලිපිය ලබාගෙන මෙය tick කරන්න.',
  'For a student under 16, first get the letter from a parent, then tick this.',
  6,
);
await t.id('ask-consent').check();
await t.hold(1);
await t.tap(
  t.id('ask-invite-new'),
  'ඉන්පසු invite code එකක් සාදන්න.',
  'Then make an invite code.',
  3.5,
);
await t.point(
  t.id('ask-invite'),
  'මෙම code එක එම student ට පමණක් දෙන්න. එය එක් වරක් පමණක් ක්‍රියා කරයි.',
  'Give this code to that student only. It works once.',
  6,
);
await t.card(
  'ඔබේ class එක සූදානම්!',
  'Students ලා අසන ප්‍රශ්න “Ask a teacher” තුළ පෙනේ. App එකෙන් තවම දැනුම් දීම් නොලැබෙන නිසා, බොහෝ දිනවල එය බලන්න.',
  'Your class is ready.\nQuestions from your students appear in “Ask a teacher”. The app does not send alerts yet, so please look on most days.',
  9,
);
await t.end();

// ---- the student is in ----

await s.card(
  'Teacher ඔබව භාරගත් පසු',
  `${SITE} නැවත විවෘත කරන්න.`,
  `After your teacher has accepted you, open ${SITE} again.`,
  5,
);
await s.open();
await s.tap(
  s.id('open-ask'),
  'දැන් home screen එකේ “Ask a teacher” පෙනේ. එය ඔබන්න.',
  '“Ask a teacher” is now on the home screen. Tap it.',
  4,
);
await s.id('ask-sharing').waitFor();
await s.point(s.id('ask-my-class'), 'දැන් ඔබ class එකට එක් වී ඇත.', 'You are now in the class.', 4);
await s.point(
  s.id('ask-share-on'),
  'කැමති නම් පමණක් ඔබේ results share කරන්න. ඒවා teacher ට සහ admin ට පෙනේ. ඕනෑම වේලාවක නවත්විය හැකිය.',
  'Share your results only if you want to. Your teacher and the admin see them. You can stop at any time.',
  8,
);
await s.card(
  'දැන් ඔබට ප්‍රශ්න ඇසිය හැකිය!',
  'පරීක්ෂණයක් කරන අතරතුර ඉහළ ඇති 💬 ඔබා, ඔබට පැහැදිලි නැති දේ අසන්න. ඔබේ නම වෙන students ලාට නොපෙනේ.',
  'Now you can ask questions.\nIn a practical, tap 💬 at the top and ask what is not clear to you. Other students do not see your name.',
  9,
);
await s.end();
await b.close();
