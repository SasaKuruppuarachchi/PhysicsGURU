# Deploying PhysicsGURU for the Phase 0 human tests

The plan: buy `physicsguru.org` at Cloudflare Registrar, host the built PWA on Cloudflare Pages
(free plan) by direct upload from this machine, and share one link with the testers. Hosting
costs nothing; the domain costs the registry price (about US$ 8–11 a year for .org; check the
price at checkout).

Why direct upload and not Git integration: you choose exactly which build the testers get, and
nothing goes live by accident on a push. A Pages project cannot switch between the two later, so
for Phase 1 (Workers + D1) a new project or a move to Workers static assets is the natural point
to reconsider (D62).

Free-plan limits that matter: 500 deploys a month, 20 000 files and 25 MiB per file per site
(the build is about 100 files and 3.3 MB), static requests and bandwidth unlimited.

## 1. Cloudflare account

1. Sign up at `dash.cloudflare.com` with an email you keep for the project. Turn on two-factor
   login (My Profile → Authentication): the domain and the site hang on this account.
2. Have a Visa or Mastercard card (or PayPal, where offered) for the domain.

## 2. Buy the domain

1. Dashboard → **Domain Registration → Register Domains**, search `physicsguru.org`.
2. If it is taken, choose another name before anything else is set up. Cloudflare does not sell
   `.lk`; that would need the LK Domain Registry and a DNS move to Cloudflare.
3. Fill in the registrant contact truthfully (ICANN requires it; Cloudflare redacts it from the
   public WHOIS by default). Keep **auto-renew** on.
4. The domain appears as a zone in the same account, with DNS on Cloudflare: nothing else to
   connect.

## 3. Build and check

```sh
pnpm install
pnpm lint && pnpm test && pnpm build
pnpm test:e2e            # optional but recommended; runs against the fresh dist/
```

Settings → Version then shows `0.0.1 · <commit> · <date>`: testers quote it in feedback. Build
from a clean, committed tree so the commit in the stamp is the code they ran.

## 4. First deploy (once)

```sh
npx wrangler@latest login                     # opens a browser to authorise this machine
npx wrangler@latest pages project create physicsguru --production-branch main
npx wrangler@latest pages deploy dist --project-name physicsguru --branch main
```

The last command prints the address, normally `https://physicsguru.pages.dev` (a different
suffix if that name is already taken on pages.dev). Open it on a phone before going on.

Wrangler is run through `npx` and is not added to `package.json`.

## 5. Connect physicsguru.org

1. Dashboard → **Workers & Pages → physicsguru → Custom domains → Set up a custom domain**.
2. Enter `physicsguru.org` and activate. The zone is in the same account, so Cloudflare adds the
   DNS record itself; the certificate is ready in a few minutes.
3. Do the same for `www.physicsguru.org`, then add **Rules → Redirect Rules** → template
   "Redirect from WWW to root" so there is one address.
4. **SSL/TLS → Edge Certificates**: turn on _Always Use HTTPS_.

## 6. Check the live site

On a cheap Android phone, in Chrome:

1. Open `https://physicsguru.org`, wait for "Ready to work offline".
2. Menu → **Install app** (or Add to Home screen).
3. Airplane mode on, open the installed app, start Experiment 26: it must load and run.
4. Settings: the version line shows the commit you deployed.

From this machine:

```sh
curl -sI https://physicsguru.org/sw.js | grep -i -E 'cache-control|x-robots'
# expect: cache-control: no-cache   and   x-robots-tag: noindex
```

`public/_headers` keeps the service worker and the page uncached (so updates arrive), caches
hashed assets for a year, and sends `noindex` so the test build stays out of search engines.
Remove the `X-Robots-Tag` line at launch.

## 7. Updating during the tests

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

Note that each address (`physicsguru.org`, `round1.…pages.dev`) is a separate origin: results
saved in the app on one address are not visible on another.

## 8. Who can open it

The link is public but unlisted (`noindex`). The app collects no data and needs no login, so
for Phase 0 that is enough. Cloudflare Access (free up to 50 users) could put a login in front,
but it asks for an email and its sessions expire, which breaks offline use and updates of the
installed app; not recommended here.

## 9. Sharing with the testers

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
> 1. ජංගම දුරකථනයේ Chrome වලින් https://physicsguru.org විවෘත කරන්න.
> 2. "Ready to work offline" පෙන්වන තුරු රැඳී සිටින්න, ඉන්පසු මෙනුවෙන් **Install app** ඔබන්න.
> 3. Experiment 26 (විශිෂ්ට තාප ධාරිතාව) අවසානය දක්වා කරන්න. අන්තර්ජාලය අවශ්‍ය නැත.
> 4. අවසානයේ **My results → Save my results as a file** ඔබා, එම ගොනුව මෙම පෝරමයට යවන්න: <form link>
>
> The app collects no data. Thank you for helping!

What to bring back for the next fix round: the form answers, the results files (they hold the
readings, mistakes and scores of each attempt), and screenshots of anything that looked wrong,
each with the version line from Settings.
