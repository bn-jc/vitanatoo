# Vitana.rsvp — Technical Specification

**Architecture:** Next.js App Router monolith (SSR + API routes), server
state in Postgres/SQLite via Prisma, no separate backend service.
**Tech Stack:** Next.js 16 · React 19 · TypeScript · Prisma 7 · PostgreSQL
(prod) / SQLite (dev) · jose (JWT) · Plunk email · Cloudflare R2 · Docker
· Coolify. (No SMS provider is currently configured — see §4.)

This document describes the codebase as it actually exists. It replaces an
earlier version of this file that specified an unbuilt, hypothetical
Python/FastAPI/htmx rewrite — that content is preserved only as
exploratory notes in `self-hosted-vitanatoo*.md` and does not describe
this repository.

---

## 1. Executive Summary & Core Value Proposition

Vitana.rsvp is a self-serve SaaS for creating and managing digital wedding
invitations, targeted at Mozambique. A couple signs up with a phone
number, builds an invitation from a template, and shares a unique link
(`/invite/<id>`) with guests. Guests RSVP, view the seating chart, sign
the guestbook, and see a gift registry — all without an account. The
couple manages guests, tables, and mass messaging from a dashboard
(`/dashboard/<id>`), and unlocks paid tiers via manual mobile-money
payment (M-Pesa/eMola/mKesh) confirmed by a platform admin.

### Core Product Capabilities

1. **Public Invitation Viewer (`/invite/<id>`)** — themed, animated
   single-page invitation: splash/envelope opening sequence, countdown,
   couple's story, program, photo gallery, RSVP form, seating-chart
   lookup, gift registry, guestbook. Rendered by
   `src/app/invite/[id]/InviteClient.tsx`, composing the section
   components in `src/components/invite/`.
2. **Guest Management Dashboard (`/dashboard/[id]/guests`)** — add/edit/
   delete guests individually or via bulk XLSX/CSV import, assign guests
   to tables, filter/search/bulk-select, per-guest WhatsApp/SMS sharing.
3. **Broadcast (`/dashboard/[id]/guests` → Broadcast tab)** — a swipeable,
   filterable "work queue" UI for mass-messaging guests (not-yet-invited /
   needs a nudge / confirmed / all) via WhatsApp deep-links or SMS, with
   editable Portuguese message templates and an AI-tone-style
   recommendation wizard (canned copy variants, not a live LLM call).
4. **Tables & Seating (`/dashboard/[id]/guests` → Tables tab)** — table
   capacity management; guests self-serve search for their table on the
   public invitation.
5. **Gift Registry** — couple lists gift-fund accounts (bank/mobile-money)
   and named registry items; guests can "claim" an item so others see it's
   taken (`src/app/api/invitations/[id]/registry/claim/route.ts`).
6. **Guestbook** — public wish/message wall, with optional host
   moderation (`requireMessageModeration` on `Invitation`).
7. **Payments & Tiers** — three tiers (`tier1`/`tier2`/`tier3`) with
   different guest-count limits, unlocked by submitting a mobile-money
   `transactionRef` that an admin manually confirms.
8. **Platform Admin (`/dashboard/admin`)** — payment confirmation, user
   list, platform config (pricing, guest limits, mobile-money numbers),
   template catalog management.

---

## 2. Technology Stack & Dependencies

| Concern | Technology | Notes |
|---|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript | `next build --webpack` (not Turbopack) per `package.json` |
| Data layer | Prisma 7 | `prisma/schema.prisma` declares `provider = "sqlite"`; the Docker build `sed`-replaces it to `"postgresql"` for production |
| Auth | `jose` (JWT) + `httpOnly` cookie | Phone + password login; OTP is signup/reset-only (see §4) |
| Password hashing | `bcryptjs` | Actively used — see §4, the schema's "deprecated" comment on `User.password` is wrong |
| SMS | **None configured** (`src/lib/sms.ts`) | `sendSMS()` is a log-only stub — the Bitlab integration it used was removed after Bitlab's API stopped working; OTP codes are generated but not delivered (see §4) |
| Email | Plunk (`src/lib/email.ts`) | Falls back to console log if `PLUNK_API_KEY` unset |
| File storage | Cloudflare R2 via `@aws-sdk/client-s3` | `src/lib/r2.ts`, presigned uploads |
| Spreadsheet import | `xlsx` | Guest bulk import (`src/lib/guests/bulkImportParsing.ts`) |
| Animation | `framer-motion` | Invite-facing splash/scroll effects |
| Icons | `lucide-react` | Used throughout, inline SVGs for brand icons (WhatsApp) |
| IDs | `nanoid`, Prisma `cuid()` | `nanoid` for short slugs (`src/lib/slug.ts`), `cuid()` for DB primary keys |
| Styling | Inline `style={{}}` + `src/app/globals.css` utility classes | No CSS Modules. Tailwind is installed and imported (`@import "tailwindcss"` in globals.css, `postcss.config.mjs` configured) but zero utility classes are actually used anywhere — dead `create-next-app` scaffold leftover, not an active convention |
| Containerization | Docker (multi-stage, `node:22`) | `Dockerfile`, `docker-compose.yml` |
| Deployment | Coolify | Health check at `GET /api/health` |

No automated test framework is configured (`package.json` has no `test`
script, no Jest/Vitest dependency).

---

## 3. Data Model (`prisma/schema.prisma`)

Seven models:

- **`User`** — `id`, `phone` (unique, login identity), `name`, `role`
  (`USER`/admin), relations to `Invitation[]` and `Payment[]`.
  `password` is annotated in the schema as "deprecated — kept for backward
  compat, never read/written" — **that comment is false**: it's required
  at signup and bcrypt-verified on every login (see §4). Don't trust it;
  fix the comment if you touch this model.
- **`Invitation`** — the couple's event: identity fields (`title`,
  `brideName`, `groomName`, images), per-section toggles and content
  (`showCountdown`, `showGallery`, `galleryImages` as a JSON string,
  `showProgram`/`programItems` JSON, `showSeating`, `showRegistry`/
  `registryItems`/`registryAccounts` JSON, etc.), styling fields
  (`customColors` JSON, `photoShape`, `layout`, `specialEffect`, ...),
  ~15 editable UI-copy strings (`welcomeText`, `eventTitle`, `rsvpTitle`,
  ...), and payment/tier fields (`isPaid`, `paidAt`, `tier`). Has one
  `Payment`, many `Guest`/`Message`/`Table`/`SentMessage`.
- **`Guest`** — `name`, `phone`, `count` (party size), `status`
  (`PENDING`/`CONFIRMED`/`DECLINED`), `openedCount` (view analytics),
  `message`, optional `tableId`.
- **`Message`** — a guestbook entry (`author`, `content`, `approved`).
- **`Table`** — `name`, `capacity`, has many `Guest`.
- **`Payment`** — one-to-one with `Invitation`. `tier`, `amount` (MZN
  cents), `method` (`mpesa`/`emola`/`mkesh`), `payerPhone`,
  `transactionRef` (unique, user-submitted), `status`
  (`PENDING`/`CONFIRMED`/`REJECTED`), `adminNote`.
- **`PlatformConfig`** — key/value store for admin-tunable settings
  (pricing per tier, guest limits per tier, mobile-money numbers, support
  contacts, grace-period hours). Defaults live in
  `src/lib/config-defaults.ts` and are used when a key is unset.
- **`OtpVerification`** — phone-keyed OTP codes (bcrypt-hashed), with
  attempt counting and lockout (`lockedUntil`).
- **`SentMessage`** — an audit log of broadcast sends (`channel`:
  `SMS`/`WHATSAPP`, `recipient`, `message`, `status`), used to compute
  "already contacted" state in the Broadcast UI and the Logs tab.

JSON-string columns (`galleryImages`, `programItems`, `registryItems`,
`registryAccounts`, `customColors`) are SQLite/Postgres-portable but mean
Prisma can't validate their shape — the TypeScript types in
`src/lib/invitations.ts` are the source of truth for their structure, not
the schema.

Note: `customColors`, `photoShape`, and `borderStyle` are still real
columns and `InviteClient.tsx` still renders them, but the Settings →
Advanced UI that let a couple *set* them (plus a 4-way splash-entrance
style picker) was intentionally removed as unused customization surface
— only the special-effect picker remains there now. Any invitation that
already has these fields set keeps rendering with them; new invitations
just have no UI to set new ones.

---

## 4. Authentication & Session Model

- **Signup** (`/api/auth/signup` → `/api/auth/signup/verify`) takes phone
  + name + a password (min 6 chars), generates an OTP meant to verify the
  phone number, then creates the `User` with the password bcrypt-hashed.
  `src/lib/otp.ts` handles code generation/verification (bcrypt-hashed at
  rest, rate-limited via `src/lib/rate-limit.ts`, attempt-locked via
  `OtpVerification.lockedUntil`).
- **⚠️ OTP codes are not actually delivered right now.** `sendSMS()`
  (`src/lib/sms.ts`) used to call the Bitlab SMS gateway; that
  integration was removed once Bitlab's API stopped working
  (`fix(sms): remove dead Bitlab SMS provider integration`), and
  `sendSMS()` is now a stub that just logs the message and reports
  success. Signup verification and password reset both depend on this —
  neither can complete for a real user until a working SMS (or other)
  provider is wired back into `sendSMS()`. This is a live production gap,
  not a hypothetical one.
- **Login** (`/api/auth/login`) is **phone + password** — it bcrypt-
  compares against `User.password` and rejects if the account has none
  (a message directs such legacy accounts to the reset-password flow to
  set one). There is no "log in via OTP each time" path, so login itself
  is unaffected by the above.
- **Password reset** (`/api/auth/reset-password/send` →
  `/api/auth/reset-password/verify`) is OTP-based and therefore currently
  broken for the same reason as signup verification.
- On successful login/signup, `src/lib/auth.ts` issues a JWT (HS256,
  30-day expiry, `jose`) and sets it as an `httpOnly`, `sameSite=lax`
  cookie named `session`.
- `getSession()` decrypts and returns the cookie payload
  (`{ user, expires }`); every API route and server component that needs
  the current user calls `getSession()` itself and checks `session.user`
  — there is no route-level auth gate in middleware. `src/middleware.ts`
  *does* exist, but its only job is rolling the session cookie's 30-day
  expiry forward on every non-excluded request (`updateSession()` in
  `src/lib/auth.ts`) so activity resets the clock; it does not redirect
  unauthenticated users or protect any route.
- `ADMIN_PHONE` (env var) seeds an admin `User` on first run
  (`scripts/promote-admin.js` can also promote an existing user).
- A `VITANA_TEST_SESSION` env var lets `getSession()` return a fixed,
  JSON-encoded session — an escape hatch for local/test scripting, not
  used in production.

---

## 5. Payments & Tiers

There is **no payment gateway integration** (no M-Pesa/eMola API calls).
The flow is manual:

1. Couple picks a tier on `/dashboard/[id]/upgrade`, sees the platform's
   mobile-money number (from `PlatformConfig`), pays externally via their
   phone's mobile-money app, and submits the resulting `transactionRef`.
2. This creates a `Payment` row with `status: PENDING`.
3. A platform admin reviews pending payments in
   `src/components/admin/tabs/PaymentsTab.tsx` and flips the status to
   `CONFIRMED` or `REJECTED`, optionally with an `adminNote`.
4. On confirmation, `Invitation.isPaid`/`tier` are updated, unlocking the
   tier's guest limit (`src/lib/guest-limit.ts`) and gated features
   (RSVP status changes, individual guest link sharing — see
   `isAllowedToAccess` checks throughout the guest-management UI).

A **grace period** (`src/lib/grace-period.ts`, `grace_period_hours` in
`PlatformConfig`) allows a newly-created invitation to behave as if paid
for a limited window before the couple pays, so they can evaluate the
product. The very first guest added to an unpaid invitation is treated as
a permanent "Test Flow" guest (`isAllowedToAccess` logic in
`GuestTableRow`/`GuestMobileCard`/`ActiveQueueCard`) so the couple can
always preview the guest experience even without paying.

Existing invitations created before this payment system existed are
grandfathered with `isPaid: true` by default (see the schema comment on
that field).

---

## 6. Guest Management & Broadcast

This is the most actively refactored area of the codebase (see §9). Data
for the whole `/dashboard/[id]/guests` route segment — the invitation,
guest list, tables, sent-message logs, and message templates — is fetched
once in `src/app/dashboard/[id]/guests/(tabs)/layout.tsx` and exposed via
a `GuestProvider`/`useGuestContext()` React context to four sibling tab
pages (Guests, Tables, Broadcast, Logs), avoiding redundant fetches.

- **Guests tab** (`(tabs)/page.tsx`): CRUD, bulk XLSX/CSV import
  (`src/lib/guests/bulkImportParsing.ts` + `src/hooks/guests/
  useBulkImport.ts`), Mozambique phone-number validation
  (`src/lib/guests/phoneValidation.ts`), filtering/search/bulk-select
  (`src/hooks/guests/useGuestFilters.ts`), tier-limit-aware add
  (`src/hooks/guests/useGuestCrud.ts`).
- **Broadcast tab** (`BroadcastSection.tsx` + `src/components/dashboard/
  guests/broadcast/*` + `src/hooks/guests/{useBroadcastQueue,
  useAutoAdvance,useSwipeNavigation,useBroadcastSend}.ts`): a queue of
  guests filtered by outreach status, swipeable (touch) or paginated
  (buttons), with per-category editable message templates
  (`RECOMMENDATIONS_BY_TYPE` in `src/lib/whatsapp-templates.ts`), a
  WhatsApp-mockup live preview, and CSV export of the queue for manual
  mass-sending outside the app.
- **Tables tab**: capacity-based table management.
- **Logs tab**: `SentMessage` audit history.

Shared, non-obvious pieces: `getStatusConfig` (RSVP status → color/label,
`GuestStatusBadge.tsx`), guest avatar initials/hue (`src/lib/
guestAvatar.ts`), a WhatsApp-markdown-subset parser (`src/lib/
parseWhatsAppFormat.tsx`, note: bold/italic work, the strikethrough regex
has a pre-existing delimiter mismatch — `~text_` not `~text~` — left as-is
since fixing it is a behavior change, not a refactor).

---

## 7. File & Directory Taxonomy

```
vitanatoo/
├── prisma/
│   ├── schema.prisma            # sqlite (dev) / postgresql (prod, via Docker sed)
│   └── migrations/
├── scripts/
│   ├── promote-admin.js         # promote a User to admin by phone
│   └── test-sms.ts
├── src/
│   ├── app/
│   │   ├── page.tsx              # marketing landing page — async Server Component,
│   │   │                         #   reads PlatformConfig via Prisma directly for pricing
│   │   ├── login/                # phone+OTP signup/login
│   │   ├── onboarding/           # post-signup invitation creation wizard
│   │   ├── templates/            # template picker (see src/lib/templates.ts)
│   │   ├── invite/[id]/          # PUBLIC invitation viewer (InviteClient.tsx)
│   │   ├── dashboard/
│   │   │   ├── page.tsx          # couple's invitation list
│   │   │   ├── admin/            # platform admin panel
│   │   │   ├── profile/
│   │   │   ├── receipt/[id]/
│   │   │   └── [id]/
│   │   │       ├── page.tsx                  # invitation overview
│   │   │       ├── upgrade/                  # payment submission
│   │   │       ├── messages/                 # guestbook moderation
│   │   │       ├── guests/
│   │   │       │   ├── [guestId]/            # single-guest edit + message composer
│   │   │       │   └── (tabs)/               # Guests/Tables/Broadcast/Logs, see §6
│   │   │       └── settings/                 # invitation editor (basic info, media,
│   │   │                                     #   sections, texts, registry, advanced)
│   │   └── api/                  # route handlers — auth, invitations, guests, tables,
│   │                             #   messages, payments, templates, upload, admin/*, health
│   ├── components/
│   │   ├── invite/                # public-facing invitation sections
│   │   ├── dashboard/
│   │   │   ├── guests/            # guest-management components (see §6)
│   │   │   │   └── broadcast/     # broadcast-tab sub-components
│   │   │   └── InvitationCard.tsx
│   │   ├── admin/tabs/            # platform admin panel tabs
│   │   └── ui/                    # generic UI (Toast, Portal, ThemeToggle, ...)
│   ├── hooks/guests/               # extracted guest/broadcast stateful logic (see §6)
│   └── lib/                        # client fetch wrappers + server utils (see §2, §4)
├── Dockerfile                      # multi-stage, node:22 → node:22-slim
├── docker-compose.yml
└── .env.example                    # documents every required env var
```

---

## 8. Environment Variables

See `.env.example` for the authoritative list. Summary:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Prisma connection string (SQLite path locally, Postgres URL in prod) |
| `JWT_SECRET` | Session-signing secret — **must** be set in production |
| `ADMIN_PHONE` | Seeds the initial admin user |
| `ADMIN_NOTIFY_EMAILS`, `ACCOUNTING_NOTIFY_EMAILS` | Alert recipients |
| `PLUNK_API_KEY` | Transactional email; blank = console-log fallback |
| `R2_ENDPOINT`, `R2_BUCKET_NAME`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_PUBLIC_URL` | Cloudflare R2 storage |

---

## 9. Known Architectural Debt

Tracked here so agents don't rediscover it from scratch each session:

- **No automated test suite.** Verification is `npx tsc --noEmit` +
  `npm run lint` + manual smoke-testing in the running app. On Windows
  x64, `next dev`/`next build` need the `--webpack` flag — Turbopack has
  no native bindings for this platform and errors out rather than falling
  back cleanly.
- **`next.config.ts` sets `typescript: { ignoreBuildErrors: true }`.**
  `next build` (and therefore the Docker image) succeeds even with type
  errors present. A green production build is not evidence the types are
  correct — run `npx tsc --noEmit` explicitly, don't infer it from a
  successful deploy.
- **Duplicated ownership-check boilerplate** across 12+ API routes
  (`getSession()` → fetch entity → compare `userId` inline, no shared
  `requireOwner()` helper).
- **God components remain in dashboard/settings**:
  `dashboard/[id]/page.tsx`, `settings/layout.tsx`, `settings/page.tsx`,
  `settings/media/page.tsx`, `onboarding/page.tsx`, `login/page.tsx`,
  `guests/[guestId]/page.tsx` — large files mixing data-fetching, form
  state, and heavy inline JSX. The guests/broadcast area was refactored
  into the `src/hooks/guests/` + `src/components/dashboard/guests/`
  pattern (see §6); apply the same pattern if refactoring these next.
- **Duplicated small utilities** across some of the above files
  (`uploadWithProgress`, `validateName`/`validateDate` between
  `onboarding/page.tsx` and `settings/layout.tsx`) not yet consolidated.
- **No section-registry pattern** in `InviteClient.tsx` — section
  inclusion/order is an if/else waterfall over `Invitation` boolean
  flags, not data-driven.
- **Migrations exist but aren't actually applied at deploy time**:
  `prisma/migrations/` has real migration files, but `start.sh` runs
  `prisma db push --accept-data-loss` on every boot instead of
  `prisma migrate deploy` — schema drift is pushed directly rather than
  tracked through the migration history. Worth knowing before assuming
  the migrations folder reflects what's actually run in production.

---

## 10. Deployment

Docker multi-stage build (`Dockerfile`): builds with `node:22`,
runs with `node:22-slim`. The build stage rewrites
`prisma/schema.prisma`'s datasource from `sqlite` to `postgresql` before
`prisma generate`, so the same schema file serves both local SQLite dev
and production Postgres. Coolify (or any Docker-Compose host) supplies
`DATABASE_URL` and the other env vars from §8 at runtime; `start.sh`
retries `prisma db push --accept-data-loss` against the database (up to
30 attempts, 4s apart — no formal migration-deploy step) before running
the built Next.js standalone server (`node server.js`). Health check:
`GET /api/health`.
