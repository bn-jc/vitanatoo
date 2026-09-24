# Plan: static landing on `vitana.rsvp` + one container per couple on `<couple>.vitana.rsvp`

Status: **draft**. Nothing here is implemented yet.

## Target topology

```
vitana.rsvp               → static marketing site (plain HTML/CSS, no Node, no DB)
luyben.vitana.rsvp        → vitanatoo image, own Postgres DB, own secrets   (our wedding)
<customer>.vitana.rsvp    → same image, same tag, own Postgres DB, own secrets
```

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

2. **Instance root `/` behaviour.** On a couple's subdomain the marketing page
   makes no sense. Add an env flag `INSTANCE_MODE=couple` (the default,
   `marketing`, keeps today's behaviour for local dev and for anyone
   self-hosting). In couple mode, `src/app/page.tsx`:
   - if exactly one **published** invitation exists → redirect to a neutral
     page for it (see open question Q1). Guests always arrive with a
     personal link, so `/` only needs to be tasteful, not functional.
   - otherwise → redirect to `/login`.
   Also in couple mode: `robots.ts` disallows everything and `sitemap.ts`
   returns `[]`. Wedding subdomains shouldn't be indexed at all.

3. **Demos: the same gallery on every instance, but the CTA depends on mode.**
   Demos aren't database rows. They're the `DEMO_INVITATIONS` constant in
   `src/lib/invitations.ts`, so every image already contains all of them, and
   their photos are on a public R2 URL that works from any host. "Usar Este
   Modelo" (`InviteClient.tsx`) goes to `/dashboard/new/from-demo/[slug]`,
   which requires a login *on the same host* and creates the copy in *that
   instance's* DB. So:
   - **Couple mode:** keep `/demos`, `/templates` and `/demo*` working (with
     `noindex`), plus the existing clone flow. The couple can browse and copy
     any demo into a new invitation, or start over with a different one,
     without contacting you. Link the gallery from the dashboard's "+ Criar Novo Convite"
     tile, not from the public `/` page.
   - **Marketing mode** (`demo.vitana.rsvp`): the same pages, but the CTA
     becomes **"Quero este modelo"**. It opens WhatsApp/email to you with
     the demo slug pre-filled (e.g. `wa.me/258…?text=Quero o modelo demo-onyx`),
     because a visitor there has no instance and no login yet. The clone
     route and `/login` aren't reachable in this mode.
   - `/terms` stays on the static landing site only.

4. **S3 key prefix per instance.** Uploads go to
   `users/${session.user.id}/…` (`src/app/api/upload/route.ts`). User IDs are
   cuids, so collisions are impossible even in a shared bucket. However,
   cleanup ("delete everything for couple X after the wedding") and per-couple
   storage accounting need a prefix. Add optional `S3_KEY_PREFIX` (e.g.
   `luyben/`) and prepend it in both upload paths. Check that
   `getStorageKey()` in `src/lib/storage.ts` still resolves keys correctly
   (it strips `S3_PUBLIC_URL`, so a prefix inside the key is fine).

5. **Docs.** Add `INSTANCE_MODE` and `S3_KEY_PREFIX` to `.env.example`,
   both compose files and AGENTS.md. Update the landing-page FAQ copy that
   says "vitana.rsvp/nome-do-convidado" (it's already stale: links are
   two-level).

Verification: `npx tsc --noEmit`, `npm run lint`, `npm run test`, plus a
manual run with `APP_URL=http://luyben.localhost:3000 INSTANCE_MODE=couple`
to check `<head>` canonical/OG tags and `/robots.txt`.

---

## Phase 2: Static landing site for `vitana.rsvp`

Goal: zero-runtime, cheap, fast, independent of any couple's container.

**Option A (recommended): separate static site, separate repo or `landing/` folder.**
- Hand-port `src/app/page.tsx` (hero, features, FAQ) to plain HTML/CSS,
  or a tiny Astro project if you want components. It's about 190 lines of
  JSX and some CSS from `globals.css`.
- Host on **Cloudflare Pages** (free, same DNS provider, see Phase 3). Vercel
  or GitHub Pages also work.
- Content changes for a sales page: drop the "self-hosted, not open to other
  clients" framing in the FAQ; add a **contact CTA** (WhatsApp link /
  `mailto:`) instead of "Entrar"; link to a live demo.
- **Demos:** the public demos (`DEMO_INVITATIONS`, `InviteClient`) are
  Next/React and data-driven, so they won't port to static HTML cheaply.
  Serve them from a **showroom instance** at `demo.vitana.rsvp` (the same
  image, `INSTANCE_MODE=marketing`, an empty DB, no owner account). The static
  site links to `demo.vitana.rsvp/demos`. The CTA there is a sales lead
  ("Quero este modelo" → WhatsApp), not a copy (see Phase 1 §3).
  The demos also ship inside every couple's instance for self-service
  copying after sign-up.

**Option B: `next build` with `output: "export"` of the current landing.**
Not viable as-is: the app has API routes, `cookies()` and dynamic routes, and
a static export would need a separate Next config/entry point. More moving
parts than Option A for a single page.

After Phase 2, the landing page in the app (`src/app/page.tsx`) matters only
for `INSTANCE_MODE=marketing` (local dev, demo instance, and third parties who
self-host).

---

## Phase 3: Infrastructure (DNS, TLS, routing)

Assumed stack: the Coolify server you already use (`docker-compose.yml` joins
the `coolify` network).

1. **DNS** (Cloudflare recommended):
   - `vitana.rsvp` apex → Cloudflare Pages (CNAME flattening).
   - `*.vitana.rsvp` wildcard A/AAAA → the Coolify VPS IP.
     With a wildcard, adding a customer needs no DNS change.
   - Explicit records override the wildcard, so `www`, `demo`, etc. can
     point elsewhere if needed.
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
5. **Cron:** `/api/cron/{countdown,rsvp-reminder,table-reveal}` are
   HTTP-triggered with `CRON_SECRET`. Use Coolify's scheduled tasks
   per resource, or one external scheduler that loops over the instance list.
   Each instance gets its own `CRON_SECRET`.
6. **WhatsApp:** one shared Evolution API server, **one Evolution instance per
   couple** (`EVOLUTION_INSTANCE_NAME=luyben`) if each couple sends from their
   own number. Otherwise use a shared "Vitana" sender number (see Q3).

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
| `SMTP_*` | shared `no-reply@vitana.rsvp` | |
| `EVOLUTION_*` | shared server, own instance name | optional |

Steps:
1. Create DB + role.
2. Create the Coolify resource from the pinned image tag and set the env above.
3. Deploy. `start.sh` runs `prisma db push`, `ensureOwnerCreated()` creates
   the login.
3b. If the couple picked a demo on the showroom, log in and open
   `/dashboard/new/from-demo/<slug>`. That creates a DRAFT invitation from
   it, so the couple's first login already shows the design they chose.
   (If this becomes routine, automate it with an `INITIAL_DEMO=<slug>` env
   var read next to `ensureOwnerCreated()`.)
4. Smoke test: `/api/health`, login, create an invitation via onboarding, upload
   an image, open `/{eventSlug}/preview`.
5. Hand over credentials. Remove `OWNER_PASSWORD` from env afterwards
   (it's only read while the `User` table is empty).
6. Add scheduled cron tasks.

**Offboarding** (e.g. 3 months after the wedding): `pg_dump` → archive,
optionally export guest list/photos for the couple, stop the container,
delete the `S3_KEY_PREFIX/` objects, drop the DB.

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
  `prisma migrate deploy` with committed migrations (`prisma/migrations`
  is already referenced by the runtime `prisma.config.js`).
- **Backups:** nightly `pg_dump` per DB to the S3 bucket (Coolify has
  scheduled DB backups built in). Test a restore once.
- **Monitoring:** uptime check on each `https://<couple>.vitana.rsvp/api/health`
  (Uptime Kuma or similar). PostHog: one project, with an `instance`
  property/super-property set from `APP_URL` so events can be filtered per couple.
- **Resource sizing:** watch RAM per container. If the VPS gets tight, the
  first lever is a shared Postgres server rather than per-couple Postgres
  containers.

---

## Open questions

- **Q1 – What should guests see at the bare `https://<couple>.vitana.rsvp/`?**
  (a) redirect to `/login`, (b) a small "this is Ana & João's wedding, use your
  personal link" page, (c) the `preview` of the (single) published invitation.
  (c) leaks the invitation to anyone who guesses the subdomain. (b) is the
  recommended middle ground.
- **Q2 – Demos:** ~~open~~ decided: both. `demo.vitana.rsvp` is the public
  showroom, where the CTA is a sales lead. Every couple instance keeps the
  gallery and the copy flow for the owner (Phase 1 §3).
- **Q3 – WhatsApp sender:** each couple pairs their own number, or everything
  goes out from one Vitana number?
- **Q4 – Custom domains:** will some customers want `anaejoao.com` instead of
  a subdomain? It works with this design (add a domain to their Coolify resource +
  set `APP_URL`), but it affects pricing/runbook.
- **Q5 – Billing/commercial:** out of scope here. Manual invoicing to start.

## Suggested order of work

1. Phase 1 (host-agnostic app + `INSTANCE_MODE`): one PR.
2. Deploy `luyben.vitana.rsvp` from the pinned image. Move your own wedding there.
3. Phase 2 static landing on `vitana.rsvp` + `demo.vitana.rsvp`.
4. Switch `db push` → `migrate deploy` (Phase 5): **before** customer #1.
5. First customer by hand using the Phase 4 runbook, then script it.
