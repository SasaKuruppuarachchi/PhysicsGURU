# Deploying PhysicsGURU for the Phase 0 human tests

The plan for Phase 0: host the built PWA on Cloudflare Pages (free plan) by direct upload from
this machine and share its free address, `https://physicsguru.pages.dev`, with the testers. No
domain is bought for Phase 0 and nothing costs money; the domain is chosen before the Phase 1
pilot (section 8, D63).

Why direct upload and not Git integration: you choose exactly which build the testers get, and
nothing goes live by accident on a push. A Pages project cannot switch between the two later, so
for Phase 1 (Workers + D1) a new project or a move to Workers static assets is the natural point
to reconsider (D62).

Free-plan limits that matter: 500 deploys a month, 20 000 files and 25 MiB per file per site
(the build is about 100 files and 3.3 MB), static requests and bandwidth unlimited.

## 1. Cloudflare account

1. Sign up at `dash.cloudflare.com` with an email you keep for the project. Turn on two-factor
   login (My Profile → Authentication): the site, and later the domain, hang on this account.
2. No payment card is needed for Pages on the free plan.

## 2. Build and check

```sh
pnpm install
pnpm lint && pnpm test && pnpm build
pnpm test:e2e            # optional but recommended; runs against the fresh dist/
```

Settings → Version then shows `0.0.1 · <commit> · <date>`: testers quote it in feedback. Build
from a clean, committed tree so the commit in the stamp is the code they ran.

## 3. First deploy (once)

```sh
npx wrangler@latest login                     # opens a browser to authorise this machine
npx wrangler@latest d1 create physicsguru-feedback
#   → copy the printed database_id into wrangler.toml ([[d1_databases]]), commit, rebuild
npx wrangler@latest d1 migrations apply physicsguru-feedback --remote
npx wrangler@latest pages project create physicsguru --production-branch main
npx wrangler@latest pages deploy dist --project-name physicsguru --branch main
```

The D1 database holds the testers' 🐞 reports (section 7); `functions/api/feedback.ts` is
deployed with the site by the same command. Both stay on the free plan (D1: 5 GB, 100 000 rows
written a day; Functions: 100 000 requests a day).

The last command prints the address, normally `https://physicsguru.pages.dev`. If that name is
already taken on pages.dev, Cloudflare adds a suffix: use the address it prints everywhere below
and in the message to testers. Open it on a phone before going on.

Wrangler is run through `npx` and is not added to `package.json`.

## 4. Check the live site

On a cheap Android phone, in Chrome:

1. Open `https://physicsguru.pages.dev`, wait for "Ready to work offline".
2. Menu → **Install app** (or Add to Home screen).
3. Airplane mode on, open the installed app, start Experiment 26: it must load and run.
4. Settings: the version line shows the commit you deployed.

From this machine:

```sh
curl -sI https://physicsguru.pages.dev/sw.js | grep -i -E 'cache-control|x-robots'
# expect: cache-control: no-cache   and   x-robots-tag: noindex
```

`public/_headers` keeps the service worker and the page uncached (so updates arrive), caches
hashed assets for a year, and sends `noindex` so the test build stays out of search engines.
Remove the `X-Robots-Tag` line at launch.

## 5. Updating during the tests

```sh
pnpm lint && pnpm test && pnpm build
npx wrangler@latest pages deploy dist --project-name physicsguru --branch main
```

An open app shows the "new version, reload" toast (never during an experiment); the tester taps
it. A bad deploy: **Workers & Pages → physicsguru → Deployments → ⋯ → Rollback** on the last good
one.

To freeze a build for one test round while you keep working, deploy it as a preview:

```sh
npx wrangler@latest pages deploy dist --project-name physicsguru --branch round1
# → https://round1.physicsguru.pages.dev  (the same build for every tester in that round)
```

Each address (`physicsguru.pages.dev`, `round1.physicsguru.pages.dev`) is a separate origin:
results saved in the app on one address are not visible on another, and the app is installed
separately for each. Keep one address for the whole of a test round.

## 6. Who can open it

The link is public but unlisted (`noindex`). The app needs no login and sends nothing except a
🐞 report the tester chooses to send, so for Phase 0 that is enough. The report endpoint is
public too: it checks every report, keeps no IP address or cookie, and accepts at most 600
reports an hour in all, which keeps a flood inside the free plan. Cloudflare Access (free up to 50 users) could put a login in front,
but it asks for an email and its sessions expire, which breaks offline use and updates of the
installed app; not recommended here.

## 7. Sharing with the testers

The Phase 0 gate: the teacher and 5 students finish Experiment 26 on a low-end Android phone,
offline, and their result is physically sensible. The other experiments are a bonus.

Before you send the link:

- The students are minors: get the teacher's and the parents' agreement. Say plainly what the
  app sends: only a 🐞 report they write and send themselves (their words, an optional
  nickname, the step they were on, the readings so far, the phone's browser name and screen
  size). Results stay on the phone otherwise. Ask them not to put their full name or phone
  number in a report.
- The 🐞 button (top right on every screen) is the main channel: a tester taps it the moment
  something is wrong, confusing, or could be better. The step, the readings, the random seed
  and the app version go with it, so most reports can be replayed exactly
  (`?debug=1&seed=<seed>`, skip to the step). It works offline: the report waits on the phone
  and goes out by itself when there is a connection.
- Optional, once at the end: a short form (Google Forms) for what a report cannot hold: phone
  model, finished yes/no, about how long, fun 1–10, clarity 1–10.
- Make a QR code of the link for the classroom (any offline QR tool, or the QR option in Chrome's
  share menu on the phone).

Message to send (WhatsApp or SMS). The Sinhala is a draft by Claude and needs the teacher's
review:

> **PhysicsGURU – A/L භෞතික විද්‍යා අතථ්‍ය විද්‍යාගාරය (පරීක්ෂණ අනුවාදය)**
>
> 1. ජංගම දුරකථනයේ Chrome වලින් https://physicsguru.pages.dev විවෘත කරන්න.
> 2. "Ready to work offline" පෙන්වන තුරු රැඳී සිටින්න, ඉන්පසු මෙනුවෙන් **Install app** ඔබන්න.
> 3. Experiment 26 (විශිෂ්ට තාප ධාරිතාව) අවසානය දක්වා කරන්න. අන්තර්ජාලය අවශ්‍ය නැත.
> 4. යමක් වැරදුණු විට, අපහසු වූ විට හෝ අදහසක් ආ විට, ඉහළ දකුණු කෙළවරේ ඇති 🐞 බොත්තම ඔබා
>    ලියා **Send** ඔබන්න. අන්තර්ජාලය නැති නම් එය දුරකථනයේ රැඳී, පසුව ඉබේම යැවේ.
> 5. ඔබේ සම්පූර්ණ නම හෝ දුරකථන අංකය වාර්තාවේ ලියන්න එපා; අන්වර්ථ නාමයක් ප්‍රමාණවත්.
>
> The app sends nothing except the 🐞 reports you send. Thank you for helping!

### Reading the reports

```sh
node scripts/feedback-pull.mjs --since 2026-12-22
```

It writes `feedback/<date>.json` (every report in full) and `feedback/<date>.md` (grouped by
experiment and step, most-reported first) and prints the summary. `feedback/` is git-ignored:
reports hold the testers' own words. Hand the summary to Claude for the next fix round; add the
form answers and any screenshots testers send.

To switch the button off (after the tests, or for a build that is not a test build), set
`FEEDBACK_ENABLED = false` in `src/feedback/store.ts`.

## 8. Later: the real domain (before the Phase 1 pilot)

Decided 2026-12-21 (D63): Phase 0 stays on pages.dev. Moving to a domain later changes the
origin, so installed apps and results saved on the phones stay behind on pages.dev; testers
re-install and their exported files are the record. Do the move before the pilot class, not
during it.

Names, in order of preference (`physicsguru.org` is taken):

1. **`physicsguru.lk`**: the ending Sri Lankan teachers and parents trust most. Cloudflare does not
   sell `.lk`: register it at the LK Domain Registry (`nic.lk`; check the price and who may
   register), then in Cloudflare **Add a domain** (free plan) and set the two nameservers
   Cloudflare gives you at the registry.
2. **`physicsguru.app`**: sold by Cloudflare Registrar at cost; HTTPS only, which this app needs
   anyway.
3. **`physicsguru.net`**.

Rejected: `.org.uk` (looks British, long to type), `.cc` and `.science` (abuse history; some
school and email filters distrust them). Before buying any name, check its renewal price, not
only the first year.

When the domain is in the Cloudflare account:

1. Dashboard → **Workers & Pages → physicsguru → Custom domains → Set up a custom domain**, enter
   the domain and activate. Cloudflare adds the DNS record; the certificate is ready in minutes.
2. Add the `www.` name too, then **Rules → Redirect Rules** → template "Redirect from WWW to
   root".
3. **SSL/TLS → Edge Certificates**: turn on _Always Use HTTPS_.
4. Buying through Cloudflare Registrar: give a truthful registrant contact (it is redacted from
   the public WHOIS) and keep **auto-renew** on.

## Accounts and "Ask a teacher" (D77, D90)

The server and its database are set up. Everybody can sign in, join a class with a code or apply as a
teacher at Settings → Account (D92). The "Ask a teacher" door on the home screen and the buttons in the
practicals show only with `?ask=1` in the address or where somebody has signed in, until `askOn()` in
`src/ask/flag.ts` returns true for everybody. Students cannot make an account before the admin has
accepted a teacher, because they need that teacher's code.

Before the door is opened to everybody:

1. Two adults you trust: the admin and at least one teacher, who look most days. Check each teacher
   with the school before accepting.
2. Ask the Data Protection Authority or a lawyer about the parent's letter for under-16s, the privacy
   notice and storing the data on Cloudflare, outside Sri Lanka. Add the privacy notice to the app.
3. The teacher's review of the Sinhala in `src/ask/locales/si.json`.

How it is set up:

- The databases are `physicsguru-ask` (real) and `physicsguru-ask-test` (test copies). After a new file
  in `migrations-ask/`, before the deploy: `npx wrangler d1 migrations apply physicsguru-ask --remote`,
  and the same with `physicsguru-ask-test --env preview`.
- `ASK_PEPPER` is a Pages secret. **If it is lost, every PIN and password stops working**: keep the
  owner's copy in a password manager. It is never in the repo.
- **The admin account**, by its owner: open `https://<the site>/?ask=setup`, type the setup code
  (`ASK_SETUP_CODE`), a username and a new password of 14 characters or more that is used nowhere else.
  Never send the password to anybody, and never put it in a file or a chat. Then delete the code, so
  that nobody can use it, and deploy again:
  `npx wrangler pages secret delete ASK_SETUP_CODE --project-name physicsguru`. Forgotten password: set
  a new code, deploy, open the same page with the same username, and delete the code again.
- **A test copy**: `npx wrangler pages deploy dist --project-name physicsguru --branch ask-test` puts it
  at `https://ask-test.physicsguru.pages.dev/?ask=1`, for made-up names only. On one computer:
  `pnpm build && node scripts/ask-dev.mjs`.
- CPU time, from `npx wrangler pages deployment tail <id> --format json`: at most 6 ms a request on
  2026-12-25; the free plan allows 10 ms (`ROUNDS` in `server/ask.ts`).
