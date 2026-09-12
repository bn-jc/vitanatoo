# Vitana.rsvp — AI Agent Operating Rules

> [!IMPORTANT]
> **Mandatory Specification Blueprint:**
> All AI assistants, coding subagents, and pair programming agents working on this codebase MUST strictly read, follow, and adhere to the master technical blueprint defined in **[`SPECIFICATION.md`](file:///c:/Users/bench/Workspace/github.com/bn-jc/vitanatoo/SPECIFICATION.md)**.

This document previously described a from-scratch Python/FastAPI/htmx
rewrite ("Vitana Self-Hosted") that was never built. It has been rewritten
to describe the actual, live product: **Vitana.rsvp**, a Next.js SaaS for
Mozambican wedding invitations.

## Core Architectural Rules & Guardrails

1. **Architecture & Tech Stack**:
   - **Next.js 16 (App Router) + React 19 + TypeScript**, deployed as a
     standalone Node server (Docker/Coolify).
   - Data layer: **Prisma 7** — SQLite in local dev, PostgreSQL in
     production (the Dockerfile rewrites `prisma/schema.prisma`'s
     `provider` at build time). Do NOT hand-write SQL migrations outside
     Prisma; do NOT introduce a second ORM.
   - Styling: inline `style={{}}` objects are the dominant convention
     throughout the app, plus a handful of global utility classes in
     `src/app/globals.css` (`.glass`, `.btn`, `.input`, etc.) and scoped
     `<style dangerouslySetInnerHTML>` blocks for one-off media queries.
     No CSS Modules are used. Tailwind is installed and `@import
     "tailwindcss"`'d in `globals.css` (`postcss.config.mjs` is
     configured for it) but there is not a single Tailwind utility class
     used anywhere in the app's JSX — it's dead weight, apparently an
     unremoved `create-next-app` scaffold default. Don't start using
     Tailwind classes; that would begin a second, currently-dormant
     styling convention alongside the inline-style one everything else
     uses.
   - No client-side state management library (Redux/Zustand/etc.) — state
     is local `useState`/`useContext` per route (see `GuestProvider` in
     `src/app/dashboard/[id]/guests/(tabs)/layout.tsx` for the pattern:
     a route-segment layout owns data fetching and exposes it via context
     to its child pages).

2. **Authentication (`src/lib/auth.ts`, `src/lib/otp.ts`)**:
   - Login is **phone number + password** (`src/app/api/auth/login/route.ts`
     bcrypt-compares against `User.password`). OTP (via SMS) is used only
     for signup verification and password reset, not for ordinary login —
     despite what the `User.password` schema comment claims
     (`// deprecated — kept for backward compat, never read/written`),
     that comment is **wrong**; the column is actively required at signup
     (min 6 chars) and checked on every login. Don't trust that comment;
     fix it if you're touching the schema.
   - Sessions are a JWT (via `jose`) in an `httpOnly` cookie, 30-day
     expiry, read per-request with `getSession()` — auth *enforcement*
     (redirecting unauthenticated users) is NOT done in middleware; every
     API route and server component that needs auth calls `getSession()`
     itself. There IS a `src/middleware.ts`, but its only job is rolling
     the session cookie's 30-day expiry forward on activity
     (`updateSession()`) — it does not gate access to any route.
   - `ADMIN_PHONE` env var seeds the admin user. Admin-only routes live
     under `src/app/dashboard/admin/` and `src/app/api/admin/`.

3. **Payments (`prisma/schema.prisma` → `Payment` model)**:
   - Mobile-money only: M-Pesa, eMola, mKesh. There is no payment
     gateway API integration — the user submits a `transactionRef` after
     paying manually, and an admin confirms/rejects it in
     `src/components/admin/tabs/PaymentsTab.tsx`
     (`src/app/api/admin/payments/`). Treat this flow as intentional
     current behavior, not a bug, unless asked to build real payment
     automation.
   - Tiers (`tier1`/`tier2`/`tier3`) gate guest-count limits
     (`src/lib/guest-limit.ts`) and feature access. Pricing/limits are
     admin-configurable via the `PlatformConfig` key-value table
     (`src/lib/config-defaults.ts` holds the fallback defaults).

4. **Messaging & Media**:
   - **No real SMS provider is currently wired up.** `sendSMS()`
     (`src/lib/sms.ts`) used to call the Bitlab HTTP gateway; that
     integration was removed (`fix(sms): remove dead Bitlab SMS provider
     integration` — Bitlab's API stopped working) and `sendSMS()` now
     just logs the message and always returns success. This means OTP
     codes for signup verification and password reset — the only thing
     that ever went through this path — are **not actually delivered to
     users right now**; they only appear in server logs. Don't assume OTP
     delivery works end-to-end until a real provider is wired back in.
     The `BITLAB_API_*` env vars and `notifyGuest()`/`guestInvite`/
     `rsvpReminder` SMS templates were removed as dead code alongside it.
   - Guest **broadcast** "SMS" (in the Broadcast tab) was never
     server-side to begin with — `openSMSShare()` in
     `src/lib/invitations.ts` just opens an `sms:` deep link on the
     couple's own device (same pattern as WhatsApp below), so it's
     unaffected by the above.
   - Guest WhatsApp messages (broadcast tab, single-guest composer) are
     sent **server-side** via a self-hosted **Evolution API** instance
     (`src/lib/whatsapp.ts`'s `sendWhatsApp()`, called from
     `POST /api/guests/[id]/notify` when `channel === "WHATSAPP"`) —
     not the official WhatsApp Business/Cloud API. `EVOLUTION_API_URL` /
     `EVOLUTION_API_KEY` / `EVOLUTION_INSTANCE_NAME` point at one
     platform-wide WhatsApp number (paired once via the Evolution API
     manager's QR code), shared across all couples/invitations — there
     is no per-couple WhatsApp instance. Falls back to mock logging when
     those env vars are blank, same bypass pattern as `sendSMS()`. The
     old `wa.me` deep-link approach (`openWhatsAppShare`) was removed;
     `openSMSShare` (still a client-side `sms:` deep link, unaffected by
     this) is the only remaining deep-link-based channel.
   - Transactional email via **Plunk** (`src/lib/email.ts`,
     `PLUNK_API_KEY`) — falls back to console-logging the email locally
     when the key is blank.
   - Images/media upload to **Cloudflare R2** via the S3-compatible SDK
     (`src/lib/r2.ts`, `src/app/api/upload/`).

5. **Directory Taxonomy**:
   - `src/app/` — Next.js App Router routes (public marketing pages,
     `/login`, `/onboarding`, `/invite/[id]` public invitation viewer,
     `/dashboard/**` authenticated couple-facing dashboard,
     `/dashboard/admin` platform admin, `/api/**` route handlers).
   - `src/components/invite/` — public invitation-facing sections
     (Splash, Guestbook, Registry, RsvpSection, seating chart, etc.),
     composed by `src/app/invite/[id]/InviteClient.tsx`.
   - `src/components/dashboard/` — authenticated dashboard UI, with
     `guests/` and `guests/broadcast/` holding the guest-management and
     mass-messaging components.
   - `src/components/admin/tabs/` — platform admin panel tabs (payments,
     users, config, templates).
   - `src/hooks/guests/` — extracted stateful logic for the guest/
     broadcast area (`useBroadcastQueue`, `useAutoAdvance`,
     `useSwipeNavigation`, `useBroadcastSend`, `useBulkImport`,
     `useGuestCrud`, `useGuestFilters`). This is the established pattern
     for pulling business logic out of page components — follow it for
     new stateful logic rather than growing another god component.
   - `src/lib/` — server/client-shared utilities and the client-side data
     API (`invitations.ts`, `users.ts` are `fetch()` wrappers, not direct
     Prisma access — Prisma is only imported from `src/lib/db.ts` and API
     route handlers).
   - `src/app/page.tsx` (the public marketing landing page) is a Server
     Component that queries `prisma.platformConfig` directly (with a
     `DEFAULT_CONFIG` fallback) to render live pricing — no client fetch,
     no new API route. This is the pattern to follow for other public,
     unauthenticated pages that need current server-side data.

6. **Known architectural debt** (do not silently "fix" these as a side
   effect of unrelated work — they are real but out of scope unless
   asked):
   - **OTP delivery is currently broken in production** — no SMS provider
     is wired up (see §4). Signup verification and password reset will
     generate and log a code but never actually send it to the user. This
     is a live gap, not hypothetical debt — flag it prominently if asked
     about signup/login reliability, and don't assume a fix exists
     elsewhere just because the code path still "runs."
   - No automated test suite (`package.json` has no `test` script). Verify
     changes by running `npm run dev -- --webpack` (Turbopack has no
     native bindings on Windows x64 — it silently falls back to WASM and
     currently errors out; the webpack flag is required there) and
     exercising the feature manually, plus `npx tsc --noEmit` and
     `npm run lint`.
   - **`next.config.ts` sets `typescript: { ignoreBuildErrors: true }`.**
     A clean `npx tsc --noEmit` is good practice but is NOT what gates
     the production Docker build — `next build` will succeed even with
     type errors present. Don't treat a passing build as proof the
     types are sound; run `tsc` explicitly.
   - 12+ API routes each re-implement the same
     "check session → fetch entity → compare `userId`" ownership check
     inline rather than sharing a helper.
   - Several dashboard/settings pages are still large, mixed-concern
     components (data fetching + form state + business logic + heavy
     inline JSX in one file) — `src/app/dashboard/[id]/page.tsx`,
     `settings/layout.tsx`, `settings/page.tsx`, `onboarding/page.tsx`.
     The guests/broadcast area (`src/hooks/guests/`,
     `src/components/dashboard/guests/`) was refactored into the
     hook+component pattern described above; the settings area has not
     been yet.

7. **Testing & Linting**:
   - `npx tsc --noEmit` — type-check.
   - `npm run lint` — ESLint (flat config, `eslint.config.mjs`); the
     repo currently carries pre-existing lint debt (mostly
     `@typescript-eslint/no-explicit-any` and unused-import warnings) —
     don't feel obligated to fix unrelated pre-existing warnings in files
     you touch only in passing, but don't add new ones either.
   - No `pytest`, no Ruff, no `uv` — those belong to a different,
     hypothetical rewrite that does not exist in this repo (see below).

## About the self-hosted rewrite notes

`self-hosted-vitanatoo.md`, `self-hosted-vitanatoo.1.md`,
`self-hosted-vitanatoo.2.md` describe an unbuilt, hypothetical
Python/FastAPI/htmx/SQLite rewrite. They are exploratory notes for a
possible future direction, not a description of this repository. Do not
treat them as authoritative for how the current app is built, and do not
assume any file, function, or route they mention exists in this codebase.
