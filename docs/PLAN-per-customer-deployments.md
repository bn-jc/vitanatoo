# Plan: marketing instance on `vitana.rsvp` + one container per couple on `<couple>.vitana.rsvp`

**Replaced:** [`PLAN-self-service.md`](./PLAN-self-service.md) runs every couple
in one shared instance instead. Phase 1 below is done and still applies;
Phases 2–5 (one container per couple) won't be built.

Status: **Phase 1 implemented** (host-agnostic app + `INSTANCE_MODE`;
see "Phase 1 implementation notes" below). Phases 2–5 are infrastructure and
operations work that hasn't started yet.

## Target topology

```
vitana.rsvp               → vitanatoo image, INSTANCE_MODE=marketing, no DB
                            (landing + /demos + /templates + /terms)
luyben.vitana.rsvp        → same image, INSTANCE_MODE=couple, own Postgres DB,
                            own secrets   (our wedding)
<customer>.vitana.rsvp    → same image, same tag, INSTANCE_MODE=couple,
                            own Postgres DB, own secrets
```

One image, two modes. The landing page, demos and templates already exist in
the app, so nothing is duplicated: a new template shows up on the public site and
in every couple's instance from the same release.

Every couple gets a **separate deployment of the same image**, not a row in a
shared database. That keeps the single-tenant app (see AGENTS.md) as it is:
no `tenantId` columns, no signup, no admin panel. "Multi-tenant" happens in
the infrastructure layer only.

Why this is the right fit here:
- **Isolation for free.** Session cookies are host-only (`src/lib/auth.ts`
  sets no `domain`), so a login on `luyben.` is never sent to `ana-joao.`.
  Separate `JWT_SECRET` + DB per instance means a bug or leak in one couple's
  instance can't expose another's guest list.
- **The app already works this way.** `OWNER_PHONE`/`OWNER_PASSWORD` bootstrap
  (`ensureOwnerCreated()`), `prisma db push` on boot (`start.sh`) and
  the GHCR image (`.github/workflows/docker-publish.yml`) mean a new
  instance is "set env vars → start container".
- **Easy to retire.** After a wedding, stop the container and dump its DB.
  Nothing else is touched.

The cost: every instance runs its own Node process (roughly 150–250 MB RAM
when idle). That's fine for tens of couples on one VPS. Only move to a shared
multi-tenant model if you reach hundreds of couples at once, and treat that
as a separate project.

---

## Phase 1: Make the app host-agnostic (code changes in this repo)

Right now `https://vitana.rsvp` is hardcoded in about 15 places. On
`luyben.vitana.rsvp` those would produce wrong canonical URLs, OG images,
sitemap entries and email links that point to the marketing site.

1. **Single source of truth for the public origin.** Add
   `src/lib/site-url.ts` exporting `getSiteUrl()` that reads `APP_URL` (which
   already exists and is used by the cron routes), strips a trailing
   slash, and falls back to `http://localhost:3000` in dev. Replace the
   hardcoded origins in:
   - `src/app/layout.tsx` (`metadataBase`, OG `url`, canonical)
   - `src/app/sitemap.ts`, `src/app/robots.ts`
   - `src/app/[eventSlug]/page.tsx`, `src/app/[eventSlug]/[guestSlug]/page.tsx`
     (fallback share image, canonical)
   - `src/app/demos/page.tsx`, `src/app/templates/layout.tsx`, `src/app/terms/page.tsx`
   - `src/app/api/cron/*/route.ts` (already on `APP_URL`, so just switch them to the helper)
   - `src/lib/date-utils.ts` ICS `UID:…@vitana.rsvp`. **Keep this constant**:
     it's an identifier, not a link, and changing it would duplicate
     calendar entries guests already imported.
   - `src/lib/email.ts` footer link. Keep it pointing to `https://vitana.rsvp`
     on purpose: that's the brand link, not the instance.
   - Client-side fallbacks (`useBulkImport.ts`, `settings/advanced/page.tsx`,
     `GuestDrawer.tsx`) already use `window.location.origin`. Only the
     SSR fallback string or display prefix needs to change.
   - Tests that assert `https://vitana.rsvp/...` set `APP_URL` in the test
     instead.

2. **`INSTANCE_MODE` flag: `marketing` | `couple`.** Add
   `src/lib/instance-mode.ts` (`getInstanceMode()`, `isMarketing()`,
   `isCouple()`). Default is `couple`, because that's what every deployment
   except the apex runs, and it's the safe default: it never shows sales copy
   or a WhatsApp-to-Vitana CTA on someone's wedding site. Local dev sets
   `INSTANCE_MODE=marketing` in `.env` when working on the landing.

   **Marketing mode** (`vitana.rsvp`) serves only the public pages:
   - `/` (landing), `/demos`, `/templates`, `/demo*`, `/terms`,
     `/opengraph-image`, `/robots.txt`, `/sitemap.xml`, `/api/health`.
   - Everything else returns 404 from `src/middleware.ts` in this mode:
     `/login`, `/dashboard/**`, `/onboarding`, `/{eventSlug}/{guestSlug}`
     (real invitations), and every `/api/**` route except `/api/health`.
     Gating it in one place (middleware) is simpler than touching every
     route, and it means the apex can't accidentally become a working owner
     login backed by no database.
   - **No database.** None of the public pages above import Prisma (the
     demos are the `DEMO_INVITATIONS` constant). `start.sh` skips the
     `prisma db push` retry loop when `INSTANCE_MODE=marketing` (otherwise it
     waits about 2 minutes for a DB that doesn't exist). Nothing on these pages
     imports `src/lib/db.ts`, so `ensureOwnerCreated()` never runs. Add a test
     that fails if that changes.
   - The "Entrar" nav link becomes a **contact CTA** (WhatsApp/`mailto:`).
     The FAQ copy is rewritten for prospective customers (drop "this
     installation was configured by the couple themselves, not open to other
     clients").

   **Couple mode** (`<couple>.vitana.rsvp`): `src/app/page.tsx` renders a
   minimal **"use your personal link" page** (decided, Q1). No redirect.
   It shows exactly three things:
   - **Vitana branding** (logo + "Vitana.rsvp", same look as the landing nav).
   - **The message** (pt), e.g. *"Este convite é pessoal. Use o link que
     recebeu por WhatsApp para abrir o seu convite."*
   - **A link to `https://vitana.rsvp`** (e.g. "Criado com Vitana.rsvp").
     It's a small referral path for guests who like the invitation. This is
     the brand URL, so it's a constant (`VITANA_URL` in
     `src/lib/site-url.ts`), **not** `APP_URL`, which on a couple instance
     points at the couple's own subdomain. The email footer link in
     `src/lib/email.ts` uses the same constant.

   Nothing more: no couple names, date, venue, photos, program, RSVP,
   login link or invitation preview. An instance can hold several
   invitations (e.g. "Sábado" + "Domingo", each with its own names/title),
   so there is no single invitation this page could represent. The page is
   therefore **fully static and never queries the DB**: it's identical on
   every couple instance, and a guest who guesses the subdomain learns
   nothing beyond "a Vitana wedding lives here". The owner goes to `/login`
   directly (include that URL in the handover message). Page metadata is
   generic too: title `Vitana.rsvp`, the generic Vitana OG image, `noindex`.
   Also in couple mode: `robots.ts` disallows everything and `sitemap.ts`
   returns `[]`. Wedding subdomains shouldn't be indexed at all.

3. **Demos: the same gallery on every instance, but the CTA depends on mode.**
   Demos aren't database rows. They're the `DEMO_INVITATIONS` constant in
   `src/lib/demo-invitations.ts`, so every image already contains all of them, and
   their photos are on a public R2 URL that works from any host. "Usar Este
   Modelo" (`InviteClient.tsx`) goes to `/dashboard/new/from-demo/[slug]`,
   which requires a login *on the same host* and creates the copy in *that
   instance's* DB. So:
   - **Couple mode:** keep `/demos`, `/templates` and `/demo*` working (with
     `noindex`), plus the existing clone flow. The couple can browse and copy
     any demo into a new invitation, or start over with a different one,
     without contacting you. Link the gallery from the dashboard's "+ Criar Novo Convite"
     tile, not from the public `/` page.
   - **Marketing mode** (`vitana.rsvp`): the same pages, but the CTA
     becomes **"Quero este modelo"**. It opens WhatsApp/email to you with
     the demo slug pre-filled (e.g. `wa.me/258…?text=Quero o modelo demo-onyx`),
     because a visitor there has no instance and no login yet. The clone
     route and `/login` are 404 in this mode (see §2).
   - The contact number/email for these CTAs come from env
     (`SALES_WHATSAPP`, `SALES_EMAIL`), not `PlatformConfig`, because the
     marketing instance has no DB.
   - `/terms`: marketing mode only (404 in couple mode).

4. **S3 key prefix per instance.** Uploads go to
   `users/${session.user.id}/…` (`src/app/api/upload/route.ts`). User IDs are
   cuids, so collisions are impossible even in a shared bucket. However,
   cleanup ("delete everything for couple X after the wedding") and per-couple
   storage accounting need a prefix. Add optional `S3_KEY_PREFIX` (e.g.
   `luyben/`) and prepend it in both upload paths. Check that
   `getStorageKey()` in `src/lib/storage.ts` still resolves keys correctly
   (it strips `S3_PUBLIC_URL`, so a prefix inside the key is fine).

5. **Runtime (not build-time) PostHog config.** Each couple has their own
   PostHog project (Q3), but every instance runs the *same* image, and today
   PostHog config is baked in at build time:
   - `src/lib/posthog-client.ts` reads `process.env.NEXT_PUBLIC_POSTHOG_KEY`.
     `next build` inlines `NEXT_PUBLIC_*` into the client bundle, so the
     key in the GHCR image is whatever the CI build had.
   - The `/ingest` reverse proxy is a `rewrites()` entry in `next.config.ts`
     derived from `NEXT_PUBLIC_POSTHOG_HOST`. Rewrites are frozen into the
     standalone build's routes manifest, so they're also build-time.

   Change:
   - New runtime env `POSTHOG_KEY` / `POSTHOG_HOST`, falling back to the old
     `NEXT_PUBLIC_*` names so existing deployments keep working.
   - The root `layout.tsx` (a server component) reads them per request and
     passes `{ key, host }` as props to the client PostHog provider.
     `initPostHog()` takes them as arguments instead of reading
     `process.env`. When the key is empty it's a no-op, as today.
   - Replace the `/ingest` rewrites with a route handler
     (`src/app/ingest/[...path]/route.ts`) that proxies to the runtime host
     (and the `-assets` host for `/ingest/static/*`). This keeps the
     ad-blocker-avoidance behaviour.
   - `src/lib/posthog-server.ts` switches to the same runtime vars.
   - Drop the PostHog `ARG`/`ENV` lines from the Dockerfile and the
     `build.args` in `docker-compose.yml`, so the published image contains
     no one's key.

   WhatsApp (`META_WHATSAPP_*`) and email (`SMTP_*`) are already read at
   runtime from `process.env` on the server, so per-instance values work
   without code changes.

6. **Docs.** Add `INSTANCE_MODE`, `SALES_WHATSAPP`/`SALES_EMAIL` `S3_KEY_PREFIX` and `POSTHOG_KEY`/`POSTHOG_HOST` to `.env.example`,
   both compose files and AGENTS.md. Update the landing-page FAQ copy that
   says "vitana.rsvp/nome-do-convidado" (it's already stale: links are
   two-level).

Verification: `npx tsc --noEmit`, `npm run lint`, `npm run test`, plus a
manual run in each mode:
- `APP_URL=http://luyben.localhost:3000 INSTANCE_MODE=couple`: check
  `<head>` canonical/OG tags, `/robots.txt` disallows everything, the demo
  clone flow works when logged in.
- `APP_URL=http://localhost:3000 INSTANCE_MODE=marketing` with **no
  `DATABASE_URL`**: the container starts immediately, the landing, demos and
  templates render, the CTA opens WhatsApp, and `/login`, `/dashboard`,
  `/api/guests` and `/sabado/x` all return 404.

---

### Phase 1 implementation notes (deviations from the text above)

- **`src/middleware.ts` → `src/proxy.ts`.** Next 16 deprecated the
  `middleware` convention. `proxy.ts` always runs on the Node.js runtime,
  which is what lets it read `INSTANCE_MODE` per request. The path lists
  live in `src/lib/instance-routes.ts`.
- **No-DB guarantee.** Next 16 preloads *every* route module at server
  start, so `src/lib/db.ts` gets imported even on the marketing instance.
  A test on page imports wouldn't stop that. Instead, `db.ts` skips its
  boot-time queries (`ensureOwnerCreated()`, slug backfills) when
  `INSTANCE_MODE=marketing`. Verified on a production build: it boots with
  no `DATABASE_URL`, logs no DB errors and creates no DB file.
- **Everything is rendered per request** (`force-dynamic` in the root
  layout, `robots.ts` and `sitemap.ts`), since the output depends on
  runtime env.
- **Canonical/OG URLs** are relative, resolved against
  `metadataBase = getSiteUrl()`.
- **`/demos` on a couple instance:** its logo links to `/dashboard`
  instead of `/`.
- **`"ingest"` is reserved** as an event slug, since the PostHog proxy
  route now lives at `/ingest/*`.
- **PostHog backward compatibility:** `docker-compose.yml` still passes
  `NEXT_PUBLIC_POSTHOG_*`, now as runtime env only (no build args), and
  they're honoured as fallbacks.

---

## Phase 2: Marketing instance on `vitana.rsvp`

Goal: the apex runs the **same image** as every couple, in marketing mode,
so the landing, demos and templates are one codebase.

1. Coolify resource `vitana-marketing`: image
   `ghcr.io/bn-jc/vitanatoo:<pinned version>`, domain `https://vitana.rsvp`
   (+ `https://www.vitana.rsvp` redirecting to the apex).
2. Env: `INSTANCE_MODE=marketing`, `APP_URL=https://vitana.rsvp`,
   `SALES_WHATSAPP`, `SALES_EMAIL`, PostHog keys. **No** `DATABASE_URL`,
   `JWT_SECRET`, `OWNER_*`, `S3_*` credentials, SMTP, WhatsApp or cron.
   If a secret isn't there, it can't leak from the public-facing container.
3. `robots.ts`/`sitemap.ts` in marketing mode list the landing, `/demos`,
   `/templates`, `/demo` and `/terms` (today's behaviour, just built from
   `APP_URL` instead of hardcoded).
4. Upgrade it like any other instance (Phase 5), usually first, because it
   has no data to lose and it's where new templates are shown to customers.

Trade-offs accepted versus a static site:
- The landing is down if the VPS is down. Mitigation: uptime monitor on
  `https://vitana.rsvp/api/health`. If it ever matters, put Cloudflare in front
  with "Always Online"/cache rules for `/`, `/demos` and `/templates`.
- One more small Node container (about 150 MB RAM, no DB).

Not chosen:
- **Hand-ported static HTML landing on Cloudflare Pages + `demo.vitana.rsvp`.**
  It needs a second copy of the landing to keep in sync, and the demos end up
  on a different host from the landing.
- **`next build` with `output: "export"`.** It doesn't work with the app's API
  routes, `cookies()` and dynamic routes without a separate Next entry point.

---

## Phase 3: Infrastructure (DNS, TLS, routing)

Assumed stack: the Coolify server you already use (`docker-compose.yml` joins
the `coolify` network).

1. **DNS** (Cloudflare recommended):
   - `vitana.rsvp` apex A/AAAA → the Coolify VPS IP (the marketing instance).
   - `*.vitana.rsvp` wildcard A/AAAA → the same VPS IP.
     With a wildcard, adding a customer needs no DNS change. Traefik routes
     each hostname to its container. An unknown subdomain gets Traefik's
     404. Optionally make that a redirect to `https://vitana.rsvp`.
   - Explicit records override the wildcard if something (e.g. `mail`)
     ever needs to live elsewhere.
2. **TLS:** Coolify's Traefik issues per-host Let's Encrypt certs
   automatically (HTTP-01), which is fine for tens of subdomains. If you
   proxy through Cloudflare (orange cloud), use Full (strict) mode and
   either a Cloudflare Origin cert or a DNS-01 wildcard cert in Traefik.
3. **One Coolify "resource" per couple:** Docker image
   `ghcr.io/bn-jc/vitanatoo:<pinned version>` + a Coolify-managed Postgres (or one
   Postgres server with **one database + one role per couple**, cheaper on
   RAM, still isolated). Domain: `https://<couple>.vitana.rsvp`.
4. **Reserved subdomains:** `www`, `demo`, `app`, `admin`, `api`, `mail`,
   `status`. Never give these to a customer.
5. **Cron:** `/api/cron/{rsvp-reminder,table-reveal,thank-you}` are
   HTTP-triggered with `CRON_SECRET`, daily; `/api/cron/rsvp-replies` (RSVP
   replies that waited while WhatsApp was down) every 10–15 minutes. Use Coolify's scheduled tasks
   per resource, or one external scheduler that loops over the instance list.
   Each instance gets its own `CRON_SECRET`.
   `GET /api/health/whatsapp` (same bearer token) is the uptime-monitor probe
   for the couple's WhatsApp: 200 while Meta accepts their number and token,
   503 otherwise. Add one Uptime Kuma monitor per instance.
6. **Per-couple channels (decided, Q3):** every couple brings their own
   WhatsApp number, email account and PostHog project. Nothing is shared
   between couples, and nothing goes out under a "Vitana" sender.
   - **WhatsApp:** their own WhatsApp Business number on Meta's Cloud API,
     with the templates in `src/lib/whatsapp-templates.ts` approved
     (language `pt_PT`). The "Ver convite" button's URL is fixed in each
     template, so each couple's templates point at their own subdomain.
   - **Email:** their own SMTP account (e.g. Gmail + app password), so
     password-reset emails come from an address they own.
   - **PostHog:** their own project key (needs Phase 1 §5).
   All three stay optional per instance, as today: blank means mock/no-op.

---

## Phase 4: Per-customer provisioning runbook

Keep this a checklist first. Script it (`scripts/new-instance.sh` or Coolify
API) once it has been run by hand 2–3 times.

| Per-couple value | Example | Notes |
|---|---|---|
| Subdomain | `ana-joao` | lowercase, `[a-z0-9-]`, not reserved |
| `APP_URL` | `https://ana-joao.vitana.rsvp` | |
| `INSTANCE_MODE` | `couple` | |
| `DATABASE_URL` | `postgresql://ana_joao:…@pg:5432/ana_joao` | own DB + role |
| `JWT_SECRET` | `openssl rand -base64 48` | **unique per instance** |
| `CRON_SECRET` | `openssl rand -hex 32` | unique per instance |
| `OWNER_PHONE` / `OWNER_PASSWORD` / `OWNER_NAME` / `OWNER_EMAIL` | couple's details | temp password, ask them to change it |
| `S3_*` | shared bucket | `S3_KEY_PREFIX=ana-joao/` |
| `META_WHATSAPP_PHONE_NUMBER_ID` / `_ACCESS_TOKEN` / `_APP_SECRET` / `_VERIFY_TOKEN` | couple's own WhatsApp Business number and Meta app | optional; blank = mock |
| `SMTP_*` | couple's own mail account | optional; blank = no password reset |
| `POSTHOG_KEY` / `POSTHOG_HOST` | couple's own PostHog project | optional; blank = no analytics |

Steps:
1. Create DB + role.
2. Create the Coolify resource from the pinned image tag and set the env above.
3. Deploy. `start.sh` runs `prisma db push`, `ensureOwnerCreated()` creates
   the login.
3b. If the couple picked a demo on `vitana.rsvp` ("Quero este modelo"), log in and open
   `/dashboard/new/from-demo/<slug>`. That creates a DRAFT invitation from
   it, so the couple's first login already shows the design they chose.
   (If this becomes routine, automate it with an `INITIAL_DEMO=<slug>` env
   var read next to `ensureOwnerCreated()`.)
3c. If the couple wants WhatsApp: add their number to a Meta app, submit
   the templates for approval, set the `META_WHATSAPP_*` env and point the
   app's webhook at `https://<couple>.vitana.rsvp/api/whatsapp/webhook`
   (subscribed to `messages`). Send one test message from the Messages tab.
4. Smoke test: `/` shows only the branding, the "use your personal link"
   message and the link to `https://vitana.rsvp`,
   `/api/health`, login, create an invitation via onboarding, upload
   an image, open `/{eventSlug}/preview`.
5. Hand over credentials. Remove `OWNER_PASSWORD` from env afterwards
   (it's only read while the `User` table is empty).
6. Add scheduled cron tasks, and an Uptime Kuma monitor on
   `/api/health/whatsapp` if the couple uses WhatsApp.

**Offboarding** (e.g. 3 months after the wedding): `pg_dump` → archive,
optionally export guest list/photos for the couple, stop the container,
delete the `S3_KEY_PREFIX/` objects, drop the DB, and revoke the couple's
WhatsApp access token and webhook in their Meta app.

---

## Phase 5: Operations

- **Releases:** tag `vX.Y.Z` → GHCR (existing workflow). Pin each instance to
  an explicit version, **not `latest`**, and roll forward one instance at a time:
  your own (`luyben`) first, as the canary. Never upgrade a couple's
  instance in the final week before their wedding.
- **Schema changes:** `start.sh` uses `prisma db push --accept-data-loss`.
  That's acceptable for one instance you control, but **dangerous across
  many customer DBs**: a column rename silently drops data in every
  instance. Before the first paying customer, switch to
  `prisma migrate deploy` with committed migrations: generate a fresh
  PostgreSQL baseline into `prisma/migrations` (none is committed today)
  and point the runtime `prisma.config.js` in the Dockerfile at it.
- **Backups:** nightly `pg_dump` per DB to the S3 bucket (Coolify has
  scheduled DB backups built in). Test a restore once.
- **Monitoring:** uptime check on `https://vitana.rsvp/api/health` and each `https://<couple>.vitana.rsvp/api/health`
  (Uptime Kuma or similar). Analytics are per couple (their own PostHog
  project). Your own visibility is the marketing instance's PostHog, plus
  uptime checks.
- **Resource sizing:** watch RAM per container. If the VPS gets tight, the
  first lever is a shared Postgres server rather than per-couple Postgres
  containers.

---

## Open questions

- **Q1 – Bare `https://<couple>.vitana.rsvp/`:** decided. Vitana branding,
  a "use your personal link" message and a link to `https://vitana.rsvp` only. No couple names, because an
  instance can have several invitations. Static, no DB access. See Phase 1 §2.
- **Q2 – Demos:** decided. They're on both: on `vitana.rsvp` itself (marketing
  mode, where the CTA is a sales lead) and in every couple instance (the
  owner's copy flow). See Phase 1 §3 and Phase 2.
- **Q3 – Messaging/analytics accounts:** decided. Each couple sets their own
  WhatsApp number, SMTP email and PostHog project. See Phase 3 §6 and
  Phase 1 §5 (PostHog must move to runtime config first).
- **Q4 – Custom domains:** will some customers want `anaejoao.com` instead of
  a subdomain? It works with this design (add a domain to their Coolify resource +
  set `APP_URL`), but it affects pricing/runbook.
- **Q5 – Billing/commercial:** out of scope here. Manual invoicing to start.

## Suggested order of work

1. ~~Phase 1 (host-agnostic app + `INSTANCE_MODE`): one PR.~~ Done.
2. Deploy `luyben.vitana.rsvp` from the pinned image. Move your own wedding there.
3. Phase 2: deploy the marketing instance on `vitana.rsvp`, then point the
   apex DNS at it.
4. Switch `db push` → `migrate deploy` (Phase 5): **before** customer #1.
5. First customer by hand using the Phase 4 runbook, then script it.
