# Vitana.rsvp — Technical Specification

**Architecture:** Next.js App Router monolith (SSR + API routes), server
state in Postgres/SQLite via Prisma, no separate backend service.
**Tech Stack:** Next.js 16 · React 19 · TypeScript · Prisma 7 · PostgreSQL
(prod) / SQLite (dev) · jose (JWT) · SMTP email (nodemailer) · S3-compatible object storage · Docker
· Coolify. (No SMS provider is currently configured — see §4.)

This document describes the codebase as it actually exists.

---

## 1. Executive Summary & Core Value Proposition

Vitana.rsvp is a single-tenant digital wedding invitation platform built
for one couple. The couple (the sole owner) logs in with a phone number
and password and can build **one or more invitations** — most couples
have just one, but a wedding split across multiple days (e.g. a Saturday
ceremony and a separate Sunday event) gets one invitation per day, each
with its own guests, program, and template. Each invitation has its own
URL slug and shares personalized guest links (`/{eventSlug}/{guestSlug}`)
with its own guest list. Guests RSVP, view the seating chart, sign the
guestbook, and see a gift registry — all without an account. The owner
manages guests, tables, and mass messaging from a dashboard
(`/dashboard/<id>`), and switches between invitations from the dashboard
root or the per-invitation header when they have more than one.

The app was originally built as a multi-tenant SaaS (self-serve signup,
paid tiers unlocked via manual mobile-money payment, a platform admin
panel) and was later stripped down to single-tenant. There is no signup
flow, no payment/tier system, and no admin surface — see §8 for what was
removed and why the git history still shows traces of it.

### Core Product Capabilities

1. **Public Invitation Viewer (`/{eventSlug}/{guestSlug}`)** — themed,
   animated single-page invitation: splash/envelope opening sequence,
   countdown, couple's story, program, photo gallery, RSVP form,
   seating-chart lookup, gift registry, guestbook. Rendered by
   `src/app/[eventSlug]/InviteClient.tsx`, composing the section
   components in `src/components/invite/`. `eventSlug` identifies which
   of the owner's invitations to show (stable, derived from its title at
   creation, editable afterwards); `guestSlug` is a stable slug made at
   creation from the guest's name (or a custom link) plus a random code,
   so it can't be guessed, unique within that invitation — e.g.
   `/sabado/ana-silva-yeuejhjs`. This replaces an opaque ID + query param
   scheme. `/demo` (and its template-showcase variants) is reserved for
   the public sample invitations; `preview-{previewCode}` as the guestSlug
   (e.g. `/sabado/preview-yeuejhjs`, the code random per invitation and
   owner-only) is the owner's own unpersonalized preview of that
   invitation.
2. **Guest Management Dashboard (`/dashboard/[id]/guests`)** — add/edit/
   delete guests individually or via bulk XLSX/CSV import, assign guests
   to tables, filter/search/bulk-select, per-guest WhatsApp sharing.
3. **Messages (`/dashboard/[id]/guests` → "Mensagens" tab)** — a
   searchable, filterable list/table UI for mass-messaging guests
   (not-sent / needs a nudge / confirmed / failed / all) via WhatsApp,
   with per-guest and bulk send, editable Portuguese message templates,
   an AI-tone-style recommendation wizard (canned copy variants, not a
   live LLM call), and CSV export for manual mass-sending outside the
   app.
4. **Tables & Seating (`/dashboard/[id]/guests` → Tables tab)** — table
   capacity management; guests self-serve search for their table on the
   public invitation.
5. **Gift Registry** — couple lists gift-fund accounts (bank/mobile-money)
   and named registry items as a wishlist; there is no claiming/reservation
   mechanic — items are just displayed with an optional store link.
6. **Guestbook** — public wish/message wall, with optional host
   moderation (`requireMessageModeration` on `Invitation`).

---

## 2. Technology Stack & Dependencies

| Concern | Technology | Notes |
|---|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript | `next build --webpack` (not Turbopack) per `package.json` |
| Data layer | Prisma 7 | `prisma/schema.prisma` declares `provider = "sqlite"`; the Docker build `sed`-replaces it to `"postgresql"` for production |
| Auth | `jose` (JWT) + `httpOnly` cookie | Phone + password login; OTP is reset-only (see §4) |
| Password hashing | `bcryptjs` | Actively used — see §4, the schema's "deprecated" comment on `User.password` is wrong |
| WhatsApp | Meta's WhatsApp Cloud API with approved templates (`src/lib/whatsapp-meta.ts`, `src/lib/whatsapp-meta-templates.ts`) when `META_WHATSAPP_*` is set; else self-hosted Evolution API (`src/lib/whatsapp.ts`) | Evolution: owner's own instance + QR-paired number. Optional; falls back to a local mock log if `EVOLUTION_API_URL`/`EVOLUTION_API_KEY`/`EVOLUTION_INSTANCE_NAME` aren't all set (see §7) |
| Email | SMTP via `nodemailer` (`src/lib/email.ts`) | Owner's own mail account — no vendor lock-in. Optional; falls back to console log if `SMTP_HOST`/`SMTP_PORT`/`SMTP_USER`/`SMTP_PASSWORD` aren't all set |
| File storage | Any S3-compatible object storage via `@aws-sdk/client-s3` | `src/lib/storage.ts`; files go through `POST /api/upload` (`uploadWithProgress()` in `src/lib/upload.ts`). Owner's own bucket (R2, MinIO, B2, Spaces, S3...) — **not optional**, unlike the channels above |
| Spreadsheet import | `xlsx` | Guest bulk import (`src/lib/guests/bulkImportParsing.ts`) |
| Animation | `framer-motion` | Invite-facing splash/scroll effects |
| Icons | `lucide-react` | Used throughout, inline SVGs for brand icons (WhatsApp) |
| IDs | `nanoid`, Prisma `cuid()` | `nanoid` for short slugs (`src/lib/slug.ts`), `cuid()` for DB primary keys |
| Styling | Inline `style={{}}` + `src/app/globals.css` utility classes | No CSS Modules. Tailwind is installed and imported (`@import "tailwindcss"` in globals.css, `postcss.config.mjs` configured) but zero utility classes are actually used anywhere — dead `create-next-app` scaffold leftover, not an active convention |
| Containerization | Docker (multi-stage, `node:22`) | `Dockerfile`, `docker-compose.yml` |
| Deployment | Coolify | Health check at `GET /api/health` |
| Testing | Vitest 3 | Two projects — `node` for `src/lib/**`/`src/app/api/**`, `jsdom` for `src/hooks/**`/`src/components/**`. Run via `npm run test` |

---

## 3. Data Model (`prisma/schema.prisma`)

Eight models:

- **`User`** — `id`, `phone` (unique, login identity), `name`, one-to-many
  `Invitation[]`. No `role` column — there is exactly one user, the owner.
  `password` is annotated in the schema as "deprecated — kept for backward
  compat, never read/written" — **that comment is false**: it's
  bcrypt-verified on every login (see §4). Don't trust it; fix the
  comment if you touch this model.
- **`Invitation`** — one of the owner's events: identity fields (`title`,
  `brideName`, `groomName`, images), a unique `slug` (the `eventSlug` in
  guest URLs — auto-generated from `title` at creation via
  `generateUniqueEventSlug()`, editable in Settings > Avançado),
  per-section toggles and content (`showCountdown`, `showGallery`,
  `galleryImages` as a JSON string, `showProgram`/`programItems` JSON,
  `showSeating`, `showRegistry`/`registryItems`/`registryAccounts` JSON,
  etc.), styling fields (`customColors` JSON, `photoShape`, `layout`,
  `specialEffect`, ...), and ~15 editable UI-copy strings (`welcomeText`,
  `eventTitle`, `rsvpTitle`, ...). Has many `Guest`/`Message`/`Table`/
  `SentMessage`. `User.invitations` is a plain one-to-many — the owner can
  have any number of invitations; `POST /api/invitations` has no cap.
- **`Guest`** — `name`, `phone`, `count` (party size), `status`
  (`PENDING`/`CONFIRMED`/`DECLINED`), `openedCount` (view analytics),
  `message`, optional `tableId`, and `slug` (the `guestSlug` in invite
  URLs — unique per invitation via `@@unique([invitationId, slug])`, not
  globally, since two different invitations can have same-named guests).
- **`Message`** — a guestbook entry (`author`, `content`, `approved`).
- **`Table`** — `name`, `capacity`, has many `Guest`.
- **`PlatformConfig`** — a generic key/value store, now only marking
  one-time boot migrations as done (e.g. `migration.guestLinkCodes`, see
  `src/lib/db.ts`).
- **`OtpVerification`** — phone-keyed OTP codes (bcrypt-hashed), with
  attempt counting and lockout (`lockedUntil`). Used only by password
  reset now (see §4).
- **`SentMessage`** — an audit log of guest message sends (`channel`:
  `WHATSAPP`/`MANUAL`, `recipient`, `message`, `status`), used to compute
  "already contacted" state in the Messages tab and the Logs tab.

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

- There is no signup flow. The one `User` row is created by
  `ensureOwnerCreated()` (`src/lib/db.ts`), which runs once at server
  boot: if `OWNER_PHONE` + `OWNER_PASSWORD` are set in `.env` and the
  `User` table is still empty, it creates that account (bcrypt-hashing
  the password), optionally with `OWNER_NAME`/`OWNER_EMAIL`. It never
  runs again once any user exists, so it's safe to leave those env vars
  in place indefinitely — see §8 for what was removed here (signup,
  admin panel) and §7 for the env var.
- **Login** (`/api/auth/login`) is **phone + password** — it bcrypt-
  compares against `User.password` and rejects if the account has none
  (a message directs such legacy accounts to the reset-password flow to
  set one).
- **Password reset** (`/api/auth/reset-password/send` →
  `/api/auth/reset-password/verify`) is OTP-based, delivered **by email**
  (not SMS). `src/lib/otp.ts`'s `sendOtp()` still keys the
  `OtpVerification` row by phone (identifying the account, same UX as
  before) but dispatches the code via `sendEmail()`
  (`src/lib/email.ts`, SMTP/`nodemailer`) to the account's `User.email`.
  Rate-limited via `src/lib/rate-limit.ts`, attempt-locked via
  `OtpVerification.lockedUntil`. If the account has no `email` set,
  `POST /api/auth/reset-password/send` returns a `400` telling the owner
  to set one in their profile first — there is no other reset channel.
  Email is optional at the app level too: with no `SMTP_*` env vars set,
  `sendEmail()` logs the code locally instead of delivering it (see §7),
  so self-service reset silently doesn't reach an inbox until SMTP is
  configured — a deliberate, documented tradeoff for an owner who chose
  not to set up email, not a bug to "fix" by re-adding SMS.
- On successful login, `src/lib/auth.ts` issues a JWT (HS256, 30-day
  expiry, `jose`) and sets it as an `httpOnly`, `sameSite=lax` cookie
  named `session`.
- The JWT carries `sv`, the `User.sessionVersion` it was signed under.
  Changing or resetting the password increments it, which ends every
  session from before; the device that made the change gets a fresh
  cookie. 10 wrong passwords in a row lock login for 15 minutes, per
  account (`src/lib/login-lockout.ts`); a password reset clears the lock.
- `getSession()` (`src/lib/session.ts`) decrypts the cookie and checks its
  `sv` against the database, returning the payload (`{ user, expires, sv }`)
  or null; every API route and server component that needs the current
  user calls `getSession()` itself and checks `session.user`
  — there is no route-level auth gate in the proxy. `src/proxy.ts`
  (Next 16's rename of `middleware.ts`) *does* exist. It rolls the session
  cookie's 30-day expiry forward on each request (`updateSession()` in
  `src/lib/auth.ts`, skipped for `/api/auth/*`) so activity resets the
  clock, and it 404s paths that don't exist in the current
  `INSTANCE_MODE` (`src/lib/instance-routes.ts`). It does not redirect
  unauthenticated users or protect any owner route.
- A `VITANA_TEST_SESSION` env var lets `getSession()` return a fixed,
  JSON-encoded session — an escape hatch for local/test scripting, not
  used in production.

---

## 5. Guest Management & Messages

This is the most actively refactored area of the codebase (see §8). Data
for the whole `/dashboard/[id]/guests` route segment — the invitation,
guest list, tables, sent-message logs, and message templates — is fetched
once in `src/app/dashboard/[id]/guests/(tabs)/layout.tsx` and exposed via
a `GuestProvider`/`useGuestContext()` React context. Unlike the directory
name suggests, there aren't four separate route files per tab: a single
`(tabs)/page.tsx` owns an `activeSection` state (`"guests" | "tables" |
"broadcast" | "logs"`, kept in sync with a `?section=` query param for
deep-linking/back-forward) and switches between four section components
inline — the `"broadcast"` key is a historical name kept internally, the
UI label is "Mensagens" (Messages).

- **Guests tab** (`(tabs)/page.tsx`, inline `GuestsContent`): CRUD, bulk
  XLSX/CSV import (`src/lib/guests/bulkImportParsing.ts` + `src/hooks/
  guests/useBulkImport.ts`), Mozambique phone-number validation
  (`src/lib/phone.ts`, shared with the API routes), filtering/search/bulk-select
  (`src/hooks/guests/useGuestFilters.ts`), add/edit/delete
  (`src/hooks/guests/useGuestCrud.ts`) — no guest-count cap.
- **Messages tab** (`MessagesSection.tsx` + `src/components/dashboard/
  guests/messages/*` + `src/hooks/guests/{useMessageBuckets,
  useMessageSelection,useSendMessage}.ts`): a searchable, filterable
  list/table (desktop) or card list (mobile) of guests bucketed by
  outreach status (not-sent / nudge / confirmed / failed / all), with
  single or bulk selection, per-category editable message templates
  (`RECOMMENDATIONS_BY_TYPE` in `src/lib/whatsapp-templates.ts` via a
  `TemplateManagerDrawer`), a WhatsApp-mockup live preview
  (`MessagePhonePreview.tsx`), bulk WhatsApp send with a progress modal
  (`BulkSendProgressModal.tsx`, retry-failed support), bulk "mark as
  contacted manually", and CSV export
  (`src/lib/exportMassSendingCsv.ts`) of the current bucket/selection for
  manual mass-sending outside the app. This replaced an earlier
  swipeable "work queue" card UI (`useBroadcastQueue`/`useAutoAdvance`/
  `useSwipeNavigation`/`useBroadcastSend` hooks, a `guests/broadcast/`
  component directory) that no longer exists in the codebase.
- **Tables tab**: capacity-based table management.
- **Logs tab**: `SentMessage` audit history.

Shared, non-obvious pieces: `getStatusConfig` (RSVP status → color/label,
`GuestStatusBadge.tsx`), guest avatar initials/hue (`src/lib/
guestAvatar.ts`), and one inline-format renderer for both the invitation's
story and message previews (`renderFormattedText()` in `src/lib/
richText.tsx`): the story uses `**bold**`/`*italic*`, messages use
WhatsApp's own `*bold*`/`_italic_`/`~strikethrough~` — on purpose, since
live stories rely on the story syntax.

---

## 6. File & Directory Taxonomy

```
vitanatoo/
├── prisma/
│   └── schema.prisma            # sqlite (dev) / postgresql (prod, via Docker sed)
├── src/
│   ├── app/
│   │   ├── page.tsx              # trimmed public landing page — static branding,
│   │   │                         #   a login link for the owner, no pricing/signup
│   │   ├── login/                # phone+password login + OTP password reset
│   │   ├── onboarding/           # ONE-TIME install wizard — reachable only while
│   │   │                         #   the owner has zero invitations; redirects to
│   │   │                         #   /dashboard unconditionally otherwise
│   │   ├── templates/            # template picker (see src/lib/templates.ts)
│   │   ├── [eventSlug]/          # PUBLIC invitation viewer (InviteClient.tsx) —
│   │   │   │                     #   eventSlug picks the invitation; demo keys handled
│   │   │   │                     #   at this level, real guests one level deeper
│   │   │   └── [guestSlug]/      # resolves eventSlug + guestSlug to invitation+guest;
│   │   │                         #   "preview-{previewCode}" is the owner's own view
│   │   ├── dashboard/
│   │   │   ├── page.tsx          # 0 invitations → /onboarding; 1+ → always shows
│   │   │   │                     #   the full list (never skips it, even for one)
│   │   │   ├── new/              # create another invitation — logged-in-only,
│   │   │   │                     #   no invitation-count gate (unlike /onboarding)
│   │   │   ├── profile/
│   │   │   └── [id]/
│   │   │       ├── page.tsx                  # invitation overview
│   │   │       ├── messages/                 # guestbook moderation (not the same
│   │   │       │                             #   "Messages" as the guests/(tabs) tab below)
│   │   │       ├── guests/
│   │   │       │   ├── [guestId]/            # single-guest edit + message composer
│   │   │       │   └── (tabs)/               # one page.tsx, 4 sections switched inline:
│   │   │       │                             #   Guests/Tables/Messages/Logs, see §5
│   │   │       └── settings/                 # invitation editor (basic info, media,
│   │   │                                     #   sections, texts, registry, advanced)
│   │   └── api/                  # route handlers — auth, invitations, guests, tables,
│   │                             #   messages, templates, upload, health
│   ├── components/
│   │   ├── invite/                # public-facing invitation sections
│   │   ├── dashboard/
│   │   │   └── guests/            # guest-management components (see §5)
│   │   │       └── messages/      # Messages-tab sub-components
│   │   └── ui/                    # generic UI (Toast, Portal, ThemeToggle, ...)
│   ├── hooks/guests/               # extracted guest/message stateful logic (see §5)
│   └── lib/                        # client fetch wrappers + server utils (see §2, §4)
├── Dockerfile                      # multi-stage, node:22 → node:22-slim
├── docker-compose.yml
└── .env.example                    # documents every required env var
```

---

## 7. Environment Variables

See `.env.example` for the authoritative list. Summary:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Prisma connection string (SQLite path locally, Postgres URL in prod) |
| `JWT_SECRET` | Session-signing secret — **must** be set in production |
| `OWNER_PHONE`, `OWNER_PASSWORD`, `OWNER_NAME`, `OWNER_EMAIL` | One-time bootstrap for the single owner account (see §4) — only takes effect while the `User` table is empty |
| `META_WHATSAPP_PHONE_NUMBER_ID`, `META_WHATSAPP_ACCESS_TOKEN`, `META_WHATSAPP_APP_SECRET`, `META_WHATSAPP_VERIFY_TOKEN` (+ optional `META_WHATSAPP_TEMPLATE_LANGUAGE`, `META_GRAPH_API_VERSION`) | Meta's official WhatsApp Cloud API: with the first two set, every WhatsApp goes as the couple's approved templates and Evolution is unused. The other two secure `/api/whatsapp/webhook`, where guests' confirm/decline button taps arrive |
| `EVOLUTION_API_URL`, `EVOLUTION_API_KEY`, `EVOLUTION_INSTANCE_NAME` | The owner's own self-hosted Evolution API instance for WhatsApp guest messaging — set these up and QR-pair a number during installation. Optional; blank = mock log fallback, no guest WhatsApp sending |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | The owner's own email account, used only to deliver password-reset codes. Optional; blank = console-log fallback, no self-service password reset |
| `S3_ENDPOINT`, `S3_BUCKET_NAME`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_REGION`, `S3_PUBLIC_URL` | The owner's own S3-compatible object storage bucket (R2, MinIO, B2, Spaces, S3...) for photo/media uploads. **Not optional** — there's no bypass; uploads fail without it |

The three communication channels above (WhatsApp, SMTP, and implicitly the
password-reset flow that depends on SMTP) are optional and independent —
the owner sets up only the ones they want during installation. With none
of them configured, the app still works end-to-end for guest management,
RSVP, guestbook, and registry. What's lost without each one: without
Evolution API, server-side WhatsApp sending is a no-op (it logs and
reports success locally but delivers nothing — the Messages tab's CSV
export remains available as a manual alternative); without SMTP,
self-service password reset isn't available (the owner would need to
change the password directly in the database). Object storage is
different: it's a hard requirement for any invitation with photos, not an
optional convenience — there is currently no local-disk fallback.

---

## 8. Known Architectural Debt

Tracked here so agents don't rediscover it from scratch each session:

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
  state, and heavy inline JSX. The guests/messages area was refactored
  into the `src/hooks/guests/` + `src/components/dashboard/guests/`
  pattern (see §5); apply the same pattern if refactoring these next.
- **Duplicated small utilities** across some of the above files
  (`uploadWithProgress`, `validateName`/`validateDate` between
  `onboarding/page.tsx` and `settings/layout.tsx`) not yet consolidated.
- **No section-registry pattern** in `InviteClient.tsx` — section
  inclusion/order is an if/else waterfall over `Invitation` boolean
  flags, not data-driven.
- **No migration history**: `start.sh` runs `prisma db push
  --accept-data-loss` on every boot — schema changes are pushed directly,
  not tracked through migrations. There is no `prisma/migrations/` folder
  (the old one was SQLite-only, stale and never applied, so it was
  removed); adopting `prisma migrate deploy` means generating a fresh
  PostgreSQL baseline.
- **The multi-tenant-to-single-tenant conversion removed the payment/tier
  system, the admin panel, and the signup flow at the application layer
  only** — the git history and some variable/prop
  names in code comments elsewhere may still reference `isPaid`, `tier`,
  or "grace period." Don't assume those concepts still exist just because
  a comment or commit message mentions them; the schema and code in this
  document are authoritative.

---

## 9. Deployment

Docker multi-stage build (`Dockerfile`): builds with `node:22`,
runs with `node:22-slim`. The build stage rewrites
`prisma/schema.prisma`'s datasource from `sqlite` to `postgresql` before
`prisma generate`, so the same schema file serves both local SQLite dev
and production Postgres. Coolify (or any Docker-Compose host) supplies
`DATABASE_URL` and the other env vars from §7 at runtime; `start.sh`
retries `prisma db push --accept-data-loss` against the database (up to
30 attempts, 4s apart — no formal migration-deploy step) before running
the built Next.js standalone server (`node server.js`). Health check:
`GET /api/health`.
