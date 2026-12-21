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
npx wrangler@latest pages project create physicsguru --production-branch main
npx wrangler@latest pages deploy dist --project-name physicsguru --branch main
```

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

The link is public but unlisted (`noindex`). The app collects no data and needs no login, so
for Phase 0 that is enough. Cloudflare Access (free up to 50 users) could put a login in front,
but it asks for an email and its sessions expire, which breaks offline use and updates of the
installed app; not recommended here.

## 7. Sharing with the testers

The Phase 0 gate: the teacher and 5 students finish Experiment 26 on a low-end Android phone,
offline, and their result is physically sensible. The other experiments are a bonus.

Before you send the link:

- The students are minors: get the teacher's and the parents' agreement, and say plainly that
  the app collects nothing; results stay on the phone until they choose to send them.
- Make a short feedback form (Google Forms is fine; it is outside the app, so the app still makes
  no network calls): phone model and Android version, app version (from Settings), which
  experiments, finished yes/no, about how long, did it stutter, which step was confusing, any
  Sinhala word that is wrong or unclear, fun 1–10, clarity 1–10, and an upload for the results
  file.
- Make a QR code of the link for the classroom (any offline QR tool, or the QR option in Chrome's
  share menu on the phone).

Message to send (WhatsApp or SMS). The Sinhala is a draft by Claude and needs the teacher's
review:

> **PhysicsGURU – A/L භෞතික විද්‍යා අතථ්‍ය විද්‍යාගාරය (පරීක්ෂණ අනුවාදය)**
>
> 1. ජංගම දුරකථනයේ Chrome වලින් https://physicsguru.pages.dev විවෘත කරන්න.
> 2. "Ready to work offline" පෙන්වන තුරු රැඳී සිටින්න, ඉන්පසු මෙනුවෙන් **Install app** ඔබන්න.
> 3. Experiment 26 (විශිෂ්ට තාප ධාරිතාව) අවසානය දක්වා කරන්න. අන්තර්ජාලය අවශ්‍ය නැත.
> 4. අවසානයේ **My results → Save my results as a file** ඔබා, එම ගොනුව මෙම පෝරමයට යවන්න: <form link>
>
> The app collects no data. Thank you for helping!

What to bring back for the next fix round: the form answers, the results files (they hold the
readings, mistakes and scores of each attempt), and screenshots of anything that looked wrong,
each with the version line from Settings.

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
