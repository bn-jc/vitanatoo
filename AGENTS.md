# Vitana.rsvp — AI Agent Operating Rules

> [!IMPORTANT]
> **Mandatory Specification Blueprint:**
> All AI assistants, coding subagents, and pair programming agents working on this codebase MUST strictly read, follow, and adhere to the master technical blueprint defined in **[`SPECIFICATION.md`](./SPECIFICATION.md)**.

This document describes the actual, live product: **Vitana.rsvp**, a
Next.js app built for one couple's own wedding invitation. It was originally built as a
multi-tenant SaaS (self-serve signup, paid tiers, an admin panel) and was
later stripped down to single-tenant: one owner logs in to manage the one
invitation, no signup funnel, no payments, no admin surface.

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
     used anywhere in the app's JSX. It isn't dead weight, though: the
     import also brings Tailwind's *preflight* reset (headings inherit
     font size/weight, lists lose bullets, images are block-level,
     buttons/inputs inherit font and have no background), which the
     whole app's look relies on — `globals.css`'s own reset only covers
     box-sizing/margin/padding. So don't drop the import as "unused"
     without replacing that reset. Don't start using Tailwind classes
     either; that would begin a second styling convention alongside the
     inline-style one everything else uses.
   - Owner-dashboard-only CSS (its darker, AA-readable accent, focus rings,
     etc.) lives at the end of `globals.css`, scoped with
     `html:has(.dash-root)` — the marker `src/components/dashboard/
     DashboardMarker.tsx` puts on every `/dashboard` and `/onboarding` page and
     on `/login` (all owner-only).
     It reaches the dashboard's portalled dialogs but never a guest's
     invitation or its preview (an `<iframe>`), so the invite's look is
     untouched. White text on the accent uses `--p-fill` (dark mode keeps it
     deep while `--p` lightens for text), and buttons are that one solid red,
     as on the landing page (`--p2` is `--p` here: no violet); status colours are `--ok`/
     `--ok-fill`/`--warn`/`--error`. Every dashboard dialog or drawer uses
     `useDialogA11y()` (`src/hooks/useDialogA11y.ts`: focus in, Tab kept
     inside, Escape closes only the top one, focus back to the opener, and
     the browser's back, a phone's swipe included, closes it too: it adds a
     history entry while open). The guest area's sections (Lista/Mesas,
     Enviar/Histórico) are pushed to the address, never replaced, so back
     steps through them.
   - In the dashboard an answer always reads the same (`getStatusConfig()`,
     `GuestStatusBadge.tsx`: Pendente amber, Confirmado green, Recusado red,
     each with its icon), and a guest's initials sit on `avatarColour()`. The
     guest and message lists draw either the table or the phone cards
     (`useMediaQuery(PHONE_WIDTH)`), never both; a phone card keeps only the
     answer, the table and "Enviar", and the drawer has the rest (answer,
     link, "Ver convite", remove). Mesas leaves out who declined
     (`waitingForTable()`), and on phones starts with five guests and the
     tables closed. Mesas, Mensagens, Histórico and the Excel code load when
     opened. `?section=broadcast&lista=falharam` opens the failed sends. Each
     dashboard area has its `<title>` (its `layout.tsx`) and one `h1`
     (`InvitationNav.tsx`, for screen readers). The words are "Guardar",
     "Remover" and "Resposta", not "Salvar", "Eliminar" or "Status" (the Excel
     column keeps "Status": files already exported have it).
   - The brand landing page (`MarketingLanding.tsx`) has its own scoped block
     at the very end of `globals.css`, `html:has(.mkt-root)` (a hidden marker
     the page renders, as do `/demos` and `/templates`, which share its top
     bar, `BrandNav.tsx`): one solid accent, no violet `--p2`, no gradient text,
     glows, tilts, blobs or scroll reveals. Shared classes (`.btn-primary`,
     `.grad`, `.mesh-bg`, `.anim-float`) keep their look everywhere else, so
     restyle the landing page there, not in those classes. Its one filled
     action (`PrimaryAction`) is "Criar o meu convite" on `platform`, "Falar
     no WhatsApp"/"Enviar-nos um email" with `SALES_WHATSAPP`/`SALES_EMAIL`,
     or "Ver os modelos" with neither, so the page never loses its main
     button; the nav says the same words, and on phones, where the top bar leaves it out, `StickyContactBar`
     pins it (sign-up or contact) once neither action row nor the plans (whose own buttons carry the plan) is on screen; unset,
     `SALES_WHATSAPP` is Vitana's own number on the brand site
     (`VITANA_WHATSAPP`, `src/lib/instance-mode.ts`), written out in the
     footer, under the prices (a plan priced "from" also gets its own "Pedir
     orçamento"), the terms and `PlanNotice`. After the hero, `ModelShowcase`
     shows real screens of four demos (two weddings, a child's birthday, an adult's). Sample account numbers in the demos are
     visibly fake (`840000000`): never one someone could send money to. Its hero
     (`HeroWhatsAppMessage.tsx`) is the invitation as a guest receives it on
     WhatsApp: `inviteTemplate()`'s real text for `demo-marfim`, under that
     demo's `/og/demo-marfim` image, linking to the demo; never retype the
     message there (its test checks it against `TEMPLATE_BODIES`). Its
     features section (`FeatureJourney.tsx`) follows the guest (where the page has
     prices, what the free plan lacks is tagged "Plano pago"; phones show only the dashboard's picture and leave out two of the "E ainda" items, which the FAQ says): four rows
     (open the invitation, answer, see their table and the gift list, then
     the couple's dashboard), each drawn as a small static copy of the real
     screen (`aria-hidden`, `demo-marfim`'s picture, programme and account,
     Marfim's colours from `getTemplate()`), then a four-item "E ainda"
     list. The "how it starts" steps sit in the closing section.
     It describes the shared app in every mode (`landingCopy()`): an account
     on `vitana.rsvp/{handle}`, messages from the Vitana number, one
     database. No customer has a site, number or database of their own any
     more, so don't promise one; only how the account starts differs (they
     sign up on `platform`, we create it from `/admin` after they write).

   - No client-side state management library (Redux/Zustand/etc.) — state
     is local `useState`/`useContext` per route: a route-segment
     `layout.tsx` owns data fetching and exposes it via context to its
     child pages, but the context object and `useXContext()` accessor
     hook live in a sibling file (e.g. `GuestContext.ts`/
     `SettingsContext.ts`), not in the layout file itself — Next's typed
     routes only allow a `layout.tsx` to export a small whitelist of
     fields (default export, `metadata`, etc.), so a layout can *use* a
     context but can't export its hook directly. See
     `src/app/dashboard/[id]/guests/(tabs)/GuestContext.ts` +
     `(tabs)/layout.tsx` for the pattern.

1a. **Deployment model — one image, one container per couple**
   (`docs/PLAN-per-customer-deployments.md`):
   - The same published image runs as the brand site on `vitana.rsvp` and
     as each couple's own instance on `<couple>.vitana.rsvp`, each couple
     with its own database and secrets. It's still single-tenant code —
     no `tenantId` anywhere; don't add one.
   - `INSTANCE_MODE` (`src/lib/instance-mode.ts`, read at runtime):
     `couple` (the default) is the full app, whose `/` is only a static
     "use your personal link" page (`src/components/instance/
     PersonalLinkPage.tsx`, never touches the DB, never shows invitation
     details), with nothing indexed. `marketing` is the brand site: the
     landing page (`src/components/marketing/MarketingLanding.tsx`),
     `/demos`, `/templates`, `/demo*` and `/terms` only. Every other path
     404s in `src/proxy.ts` (list in `src/lib/instance-routes.ts`), and it
     runs with **no database** (`start.sh` skips `prisma db push`). Keep
     every page reachable in marketing mode free of Prisma/`@/lib/db`
     imports.
   - `/templates` (wedding templates only) saves the chosen template to
     `?invId=` for an owner (couple, or `platform` with an invitation), asks
     us for it in marketing mode, and sends `platform` visitors to
     `/criar-convite`; each card's "Ver exemplo" opens that template's demo in
     another tab, so a new template needs a demo in `DEMO_INVITATIONS`
     (a card without one just has no "Ver exemplo"). Demos never use a
     customer's names, photos, venue or words, nor any photo at all: every
     picture in them is our own drawing, bundled in `public/demo-art` (the couples'
     by `scripts/demo-couples.mjs`; keep their file names, which invitations copied
     from a demo link to). The photo cover without a photo shows one too
     (`luzes.jpg`, no people: it's on real invitations), and so do the wedding ads (`marketing/anuncios/casal.jpg`).
   - Demo "Usar Este Modelo" copies the demo into the owner's instance in
     couple mode, and on `platform` starts the visitor's own invitation on its
     template (`/criar-convite?template=`, as `/templates` does; a retired
     template's demo is still copied, `fromDemoPath()`), but becomes "Quero este modelo" (a WhatsApp/email to us,
     `SALES_WHATSAPP`/`SALES_EMAIL`) in marketing mode. Client components
     read the mode via `useInstance()` (`src/lib/InstanceContext.tsx`),
     which the root layout fills in.
   - **Nothing per-instance may be baked in at build time.** Use
     `getSiteUrl()` (`APP_URL`) for this instance's own absolute URLs and
     `VITANA_URL` for brand links (`src/lib/site-url.ts`), never a
     hardcoded `https://vitana.rsvp`. PostHog is configured at runtime
     (`POSTHOG_KEY`/`POSTHOG_HOST`, `src/lib/posthog-config.ts`), passed
     down by the root layout, and proxied by the `src/app/ingest/[...path]`
     route handler rather than `next.config.ts` rewrites, which are
     frozen at build. Don't add new `NEXT_PUBLIC_*` config. The root
     layout is `force-dynamic` for the same reason.
   - **`platform`** (`docs/SHARED-APP.md`) is the shared app on
     `vitana.rsvp` for every customer at once: the brand pages of `marketing`
     plus the full app, with a database. Each customer is a `User` with a
     `handle` (`src/lib/customer-handle.ts`; reserved words and demo names
     refused). Every "Criar o meu convite" goes to `/criar-convite` (only in this mode): the invitation
     first, the account last. A visitor makes it in the same `InvitationWizard`
     (`visitor`: step 1 and 2 of 3), sees it whole with "Abrir o convite" (`FullPreview`, which has the same button to go on), and
     "Guardar o convite" keeps it in their browser for a week (`keepReady()`,
     `src/lib/ready-invitation.ts`: names and date only) and goes on to `/criar-conta?next=`
     `SAVE_READY_PATH`, whose `?guardar=1` saves it by itself once they're in (login and sign-up
     pass `next` to each other; both are drawn as step 3 of 3, `AccountStep`, with that
     invitation). One left unsaved is offered again: under the landing page's button
     (`ContinueInvitation`), on `/criar-conta`, on `/onboarding` (`resume`) and on the dashboard
     (`UnsavedInvitation`). That the account comes next is said in the sticky button bar. Don't put the account before it again.
     Each step names one problem every host knows and answers it with the thing itself, in our own words (Apple's way of telling, never its phrases or look), in place of
     small print, never as extra steps or a feature list: "Quantos vêm, afinal?" under step 1's form (`AnswersScene`, first invitations only), "Um PDF no grupo perde-se" over
     their own invitation, whose picture opens it, "Mais uma palavra-passe para esquecer?" on the account, "A lista ainda está no caderno?" on the first-guests card. Only
     what the free plan does too, true for a wedding and a birthday. A date already gone is refused on step 1, and a wedding less than a week away starts with answers open until the day before. Customers sign up themselves at `/criar-conta` (the landing page's "Entrar" goes to `/login`) (name, phone,
     email, handle checked live with suggestions, `src/lib/signup.ts`, then a
     WhatsApp code creates the account) and log in at `/login` with their
     phone and a WhatsApp code: no passwords there (see §2). We can also
     create one from `/admin` (the customer list and "Criar cliente") or with
     `POST /api/admin/customers` (`Authorization: Bearer $ADMIN_SECRET`).
     `/admin` opens only for accounts whose number is in `ADMIN_PHONES`
     (`isAdminAccount()`, `src/lib/admin-auth.ts`), logged in at `/login` by
     phone and code like any customer; anyone else gets a 404, and someone
     logged out is sent to `/login?next=/admin`. It lists every customer with their
     invitations; "Entrar no painel"/"Entrar como cliente" (`POST /api/admin/
     customers/[id]/act-as`) opens a customer's own dashboard as them, to help
     (`src/lib/admin-acting.ts`): the session is the customer's plus
     `SessionPayload.admin` (who is really there), so every page and ownership
     check works unchanged, a banner (`ActingAsBanner`) says whose account it
     is, and "Voltar à administração" (`POST /api/admin/return`) logs the admin
     back in as themselves. `getSession()` ends it after 8 hours, once the
     admin's number leaves `ADMIN_PHONES`, or when either account's sessions
     are ended. The list is compact rows that open in place
     (`CustomerRow`), 25 at a time; `GET /api/admin/customers` searches, filters and
     orders every customer in code (`findCustomers()`, `src/lib/admin-customers.ts`,
     so accents don't matter on any database), so never look for a customer in
     only the ones the page holds (`useCustomerPicker()` finds one). The plans are
     on their own page, `/admin/planos`, and so is whether WhatsApp, storage and email
     work (`/admin/integracoes`, `GET /api/admin/integrations`): that's ours, never shown
     in a customer's dashboard, whose `/api/integrations/status` answers only WhatsApp's
     state. Nor do customers' routes send an exception's own words (`logError()` them). "Mudar endereço" (`PUT /api/admin/
     customers/[id]/handle`, `src/lib/change-handle.ts`) changes `User.handle`
     with every copy of it; links under the old one redirect. An
     open row only shows the account: whatever changes it is hidden until "Alterar
     conta" (`changing`, one customer at a time, kept by `CustomersSection`; "Dar plano" on an event without one is
     always there), and every change in `/admin` and `/admin/planos` is confirmed
     first with `ConfirmModal`, `careful` (starts on Cancelar) and with its
     `changes` (now → after). A form there reports typed text with `useUnsaved()`, so
     closing it asks first (`UnsavedGuard`). Keep new admin actions to that: never one tap, nor
     on select. A customer's row also adds other numbers that log in to the
     same account (`LoginPhone`, `POST`/`PUT`/`DELETE /api/admin/customers/[id]/
     phones`: add, make it the account's own to hand it over, take off), so
     find an account by phone with `findAccountByPhone()`/`phoneHasAccount()`
     (`src/lib/login-phones.ts`), never `User.phone` alone; admin accounts
     can't have any. "Mover para outro cliente" (`POST /api/admin/invitations/[id]/
     move`, `src/lib/move-invitation.ts`) hands an invitation to another account:
     its files are copied to the new owner's folder, and links under the old
     owner's handle redirect (`InvitationFormerHandle`); a paid plan
     goes with it, a free one doesn't (`planMovesAlong()`, `src/lib/plans.ts`). An admin with no invitations of their own lands on `/admin`
     after logging in. Every `/api/admin` route calls
     `requireAdmin()`, which also takes `ADMIN_SECRET` as a bearer, for scripts
     only: there is no admin password form, admin cookie or login codes handed
     out by hand any more (they were removed once Meta approved
     `vitana_codigo`; don't bring them back). The `OWNER_*` boot account is skipped. Their links are
     `/{handle}/{event}/{guest}` (and `/{handle}/{event}/preview-{code}`),
     served by `src/app/[eventSlug]/[guestSlug]/[guest]/page.tsx` through
     the shared `src/app/[eventSlug]/invite-page.tsx`, which checks the
     owner's real `User.handle`; the two-part links 404 there, and the
     three-part ones 404 on a couple's instance. Every link the app builds
     goes through `eventPathSegment()`/`guestPath()`, which read
     `Invitation.ownerHandle`, a copy of the owner's handle stamped by the
     server at creation and never taken from a request. Event slugs stay
     unique across all customers. `src/app/api/cross-account.test.ts`
     finds every API route and checks that customer B, logged in, gets
     nothing of customer A's and changes nothing: a new route is checked
     automatically, or must be listed there as public with the reason.
     Deleting an invitation (`deleteInvitationWithFiles()`) deletes only files in its
     owner's own folder (`userFolder()`), whatever its image fields link to, and
     keeps those another of their invitations shows (a copy shares them).
     On the sign-up form "Receber código" is never greyed out: tapped too early it says
     what's missing and goes there; the link name fills itself in and is only a line with
     "Mudar", numbered when the name's usual ones are taken (`freeHandleSuggestions()`), so
     nobody is ever asked to invent one. A refused number says what's wrong with it (`phoneProblemText()`),
     and the code's sixth digit goes ahead by itself, there and on `/login`, which also keeps the code step
     across a reload (`src/lib/login-draft.ts`), offers "Criar conta" there (it never says a number has no account) and sends
     whoever is already logged in straight on. Before the first guest, Convidados and Mensagens show only the button to add
     one (and the Excel menu), and Mensagens never shows two notices at once.
     **Plans** (`docs/SHARED-APP.md`, Plans and prices): on `platform` each
     event has its own plan, `Invitation.planId` (`Plan` rows, set up in `/admin` ›
     Planos, with a price in meticais, type of event and people), plus
     `extraGuests` paid for on top, given by us under the invitation in the
     customer's row in `/admin` once they've paid (`setEventPlan()`,
     `src/lib/event-plan.ts`); nothing is charged in the app. A paid extra date of
     the same couple's event (`extraDateOfId`) carries a copy of the main one's
     plan. These fields are never taken from a request, copied with an invitation
     or sent to guests. `User.planId` is only the plan an account had before that: it
     still covers new invitations up to its `invitationLimit`
     (`newInvitationPlan()`). Without a plan an event is on the
     free plan (`isFreeEvent()`): published with a date and up to `FREE_GUEST_LIMIT`
     people, one upcoming event at a time per account; its owner sends by hand from
     their own WhatsApp (`useOwnWhatsAppSend()`, which then asks "Enviou?" and marks the guest contacted only on a yes), Vitana sends it nothing (notify,
     the reply resends, automatic replies, and the crons via `withPlanWhere()`),
     and it has no tables or keepsake PDF. What the plan lacks is said once, where the
     feature lives (`PaidPlanNote`); controls elsewhere that could do nothing are hidden
     (table pickers show only once there are tables). Every invitation starts as a draft
     (`POST /api/invitations`). Once published its names are fixed, and its date
     from the event on (`src/lib/event-locks.ts`), except for an admin acting as the
     customer; so is its link (`slug`, `linkLocked()`, `oldTerms` ones too), which only an
     admin changes then. "Adicionar outro dia" (`AddDayCard`, the clone route's `extraDate`)
     adds a date of the same event, unpaid until we give it the plan. Invitations
     from before the free plan carry `oldTerms` (boot step `migration.oldTerms`): they keep
     their tools (`hasPaidTools()`), 6 months, and open names. Fields only the
     server sets are listed in `SERVER_SET_FIELDS` (`src/lib/db-utils.ts`). `PlanNotice`
     says what the free plan has on the dashboard, with our M-Pesa/e-Mola numbers (set in
     `/admin/planos`, kept in `PlatformConfig`, never in the code: the repo is public;
     `src/lib/payment-accounts.ts` and `payment-accounts-server.ts`, which emails the admins
     each change; sent by `/api/auth/me` only to an account
     with something unpaid) and a WhatsApp button for the receipt. Every check is in `src/lib/plan-limits.ts` and
     answers null off `platform`, so a couple's instance is never limited; a
     new route that publishes, sends or adds guests must call it. The landing
     page lists the public plans (`PricingSection`, read by `src/app/page.tsx`
     through a dynamic import of `src/lib/public-plans.ts`, only on
     `platform`: `marketing` has no database). A boot step
     (`migration.plans`) gives customers who already
     had an invitation a hidden "Fundador" plan with no limits; the next
     (`migration.planPerEvent`) gave every invitation its account's plan and added
     `EVENT_PLANS`, and `migration.publicEventPlans` shows those on the landing page
     in place of the older ones; `migration.launchPrices` (`src/lib/price-list.ts`) set the
     launch prices there and removed the older ones nobody has. The free plan's card there is in `PricingSection`, not a
     `Plan` row, and what more people or another day cost is worked out by
     `planExtras()`; the copy about plans shows only with plans (`priced`).
     An offer (`src/lib/plan-offer.ts`, one at a time, set in `/admin/planos`, kept in `PlatformConfig`) lowers
     chosen prices between two days by itself: `getPublicPlans()` answers today's price, with what it
     normally is in `offer`, so never write an offer into `Plan.price`, and say the last day wherever its price shows.
     Under the cards, so "Preços" opens on a price, `PROMISES` says what every plan gives (no cut of the gifts, free past the
     party, a link per guest, an optional gift list): keep each true on the free plan too, and never name a competitor.
     What every paid plan has is listed once above their cards; each card's "Escolher …"
     goes to `/criar-convite?plano=`, and the choice is kept in the browser
     (`src/lib/chosen-plan.ts`) for `PlanNotice` and the receipt message to name; the wizard names it too, if it's one we sell.
     `CustomerQuote` shows customers' own words, names and one photo after the models (a wedding, then a
     birthday: its photo is of the parents, never the child, and goes at `photoUntil`, before retention deletes it), only with
     their agreement, and links to the demo of the template they chose, never to their invitation; on phones a long one
     shows its first paragraph, the rest behind "Ler tudo" (`QuoteText`). `/criar-conta`, and `/login` on `platform`, carry
     `.mkt-root` too, so they look like the landing page.
     On `platform` an invitation is deleted that way after its `eventDate`: 2 weeks
     on the free plan, 2 months on a paid one, 6 months with `oldTerms` (never one without a date), by the daily `POST /api/cron/
     retention`, as the terms (`/terms`, section 8) promise; its owner is emailed
     3 days before, and never deleted without it (`deletionWarnedAt`), its dashboard warns
     from the event on, for the last 30 days (`RetentionNotice`), and nothing is deleted sooner
     than 30 days after retention first ran (`retention.startedAt`). The numbers
     live in `src/lib/retention.ts`, which the terms read: change both together
     (`docs/SHARED-APP.md`, Retention).
   - Uploads go under the optional `S3_KEY_PREFIX` (`buildUploadKey()` in
     `src/lib/storage.ts`) so couples can share a bucket.

2. **Authentication (`src/lib/auth.ts`, `src/lib/session.ts`, `src/lib/otp.ts`)**:
   - **On the shared app (`platform`) there are no passwords.** Login is phone
     → 6-digit code by WhatsApp → session (`/api/auth/code/send` and
     `/verify`; signup `/api/auth/signup/check`, `/start` and `/verify`;
     `CodeSignInForm`/`useCodeSignIn`, `SignupForm`/`useSignup`). Codes come
     from `src/lib/login-code.ts` (`issueCode()`/`checkCode()`/
     `sendCodeByWhatsApp()`, sharing `OtpVerification` and its limits with the
     password-reset code) through Meta's authentication template
     `vitana_codigo` (`sendWhatsAppLoginCode()`), which on a live server never
     falls back to logging the code. `/api/auth/code/send` answers the same
     whether or not the number has an account. The password login, reset and
     change routes 404 there (`notOnPlatform()`), and the profile page shows no
     password card (`ChangePasswordCard`), and the code and signup routes 404
     everywhere else (`platformOnly()`, `src/lib/platform-only.ts`). What
     follows describes a couple's own instance.
   - Login is **phone number + password** (`src/app/api/auth/login/route.ts`
     bcrypt-compares against `User.password`). A logged-in owner changes it
     from the profile page (`POST /api/auth/password`, given the current
     one). OTP (delivered by email, not SMS — see §3) is used only for
     password reset, not for ordinary login.
   - 10 wrong passwords in a row lock login for 15 minutes
     (`src/lib/login-lockout.ts`, `User.failedLoginAttempts`/
     `loginLockedUntil`). It's per account, not per IP, so it holds however
     the guesses arrive; a password reset still works while locked and
     clears it, so nobody can shut the owner out by guessing.
   - Sessions are a JWT (via `jose`) in an `httpOnly` cookie, signed with
     `JWT_SECRET` (required on a couple instance in production: `start.sh`
     won't start without it and `getJwtSecret()` refuses the built-in
     fallback, which ships in the image), 30-day expiry. Each carries the
     `User.sessionVersion` it was signed under; changing or resetting the
     password bumps it, ending every other session (a stolen cookie
     included). Logging out only clears this browser's cookie.
   - Read the session with `getSession()` from **`src/lib/session.ts`**,
     which checks the signature *and* the version against the database.
     `auth.ts`'s `readSessionCookie()` only checks the signature; it's
     there so `auth.ts` needs no database, for `src/proxy.ts` (which also
     runs on the marketing site). Auth *enforcement* (redirecting
     unauthenticated users) is NOT done in the proxy; every API route and
     server component that needs auth calls `getSession()` itself.
     `src/proxy.ts` (Next 16's rename of `middleware.ts`, Node.js runtime)
     has two jobs: rolling the session cookie's 30-day expiry forward on
     activity (`updateSession()`), and instance-mode path gating (see §1a)
     — it never redirects to login.
   - There is no signup flow and no admin role. `User` has no `role`
     column — every logged-in user is the one owner. The owner can create
     **more than one invitation** (e.g. a two-day wedding: "Sábado" and
     "Domingo"), each independently editable with its own guests/program/
     template and its own URL slug (`Invitation.slug`, auto-generated at
     creation from `title`, editable in Settings > Avançado). Guest-facing
     invite URLs are therefore two levels deep — `/{eventSlug}/{guestSlug}`,
     resolved by `src/app/[eventSlug]/[guestSlug]/page.tsx` — not the flat
     `/{guestSlug}` root-level slugs of the original single-invitation
     design. `src/app/dashboard/page.tsx` always shows the full list of
     the owner's invitations (even just one), each linking into its own
     dashboard, plus a "+ Criar Novo Convite" tile to `/dashboard/new`.
     `src/app/onboarding/page.tsx` is install-time only — it redirects away
     unconditionally once any invitation exists and never runs again;
     `/dashboard/new` is the general-purpose "create another invitation"
     entry point (no gate beyond being logged in). Both, and `/criar-convite` before there's an account (§1a), render the same
     `src/components/onboarding/InvitationWizard.tsx`: two short steps in the
     landing page's look (`.onb-*` in `globals.css`). `DetailsStep` asks only
     what the invitation can't do without (names and date; a birthday also
     ela/ele and an optional age), `LookStep` shows three templates that suit it
     (`startingTemplates()`, `src/lib/onboarding-templates.ts`), the first
     already chosen (a birthday under 13 gets `boneca` or
     `safari`, from 13 or with no age `disco-de-ouro`), with the rest behind "Ver todos". The chosen one is
     the real invitation with their names, in an iframe of `/onboarding/preview`,
     which reads the unsaved invitation from the tab's storage
     (`src/lib/new-invitation.ts`), never from the address. Don't add
     fields there: photos, music, the place, the programme, parents, who
     invites and "Parentesco" are for Settings. Creating it lands on its
     dashboard with `?created=true`, where `InvitationReady` shows the real
     invitation and offers one thing, its cover photo (and turns `splashReveal`
     on with it, so a cover that blurs the photo shows it sharp). Then the first
     next step (`PlaceStep`) asks where and at what hours, before the guests: the
     programme's hours are only our guess. One place, then one short line per moment
     with the place it will show ("Mudar" gives it its own). Until there's a place and a guest
     (`readyToPublish()`) the header's "Publicar" stays quiet, and until there's a
     guest the dashboard shows no counters, planning card or activity (no zeros), its one
     filled button is the next step's, and "Exportar PDF" waits for publishing. The next step always
     comes before `PlanNotice`. Every new wedding starts on the same
     three moments (`newInvitationDefaults()`: Cerimónia Religiosa, Cerimónia
     Civil, Copo de Água), whatever its template; they're saved in the order of
     their hours, each may have its own place, and any can be taken off.
     It also says how the invitation opens (envelope, doors…) and where to
     change that. The dashboard's "Dê mais vida ao convite" (`IdeasCard`) then
     suggests one thing per sitting that suits the event and its guests, or a
     default worth knowing they can change (`tip`), and rests a random 1 to 4
     days before the next (`src/lib/idea-timing.ts`, kept in the browser; what the
     just-created page said is held back 3 days, `holdIdeas()`). Before any of
     that come the four things that make the invitation theirs (`ESSENTIALS`, `essentialIdeas()`; wedding:
     cover photo, parents' names, the couple's photos, their story; birthday: cover photo, who invites,
     gallery, balloons), together as chips, until they're all there or put aside; never more than those. Followed
     into the settings (`?ideia=`), a bar leads to the next one missing (`EssentialsNext`), and
     takes the cover photo or turns the balloons on itself, as their card does (`EssentialsCard`, right after
     the next step, above `PlanNotice`; `useCoverPhoto()`, whose failure stays on the page, `PhotoFailed`); a section that's
     off opens there to fill in and turns on with the first change (`fillWhenAsked`, never for one that
     messages guests); the "Publicar" question shows the hours and place to check (`scheduleCheck()`: the hours start as our guess) and names what's missing (`publishDescription()`). On
     request it names them all as small chips in four folded groups, with what's already on and what's "Plano
     pago" (keep it that short: a long page of advice tires customers); the list and its rules are in `src/lib/invitation-ideas.ts`, so a new
     owner-facing feature is added there. Only options that send nobody a
     message get its one-tap "Ligar".
     `trackOnboarding()`
     (`posthog-client.ts`) counts each step, never with names, phones or dates.
     `trackSignupProblem()` says which sign-up field stopped someone and why, as a fixed
     word (`src/lib/signup-problems.ts`), never what they typed, even when they leave without
     tapping the button. `PageProgress` counts the seconds and the scroll on the landing page
     (`page_progress`), since Instagram's browser may close without a `$pageleave`.
     What's typed survives a reload (`keepDraft()`, the tab's storage only): phones
     reload a page left in the background.
     Every offered template needs two screens in `public/demo-art/ecras`: its
     demo's, or, without a demo, from `scripts/template-screens.mjs`; and the picker's
     small picture, `modelo-{id}.webp`, with "Nome" for the names (`scripts/template-thumbs.mjs`).
   - The one `User` row is created by `ensureOwnerCreated()` in
     `src/lib/db.ts`, which runs once at boot: if `OWNER_PHONE` +
     `OWNER_PASSWORD` are set in `.env` AND the `User` table is empty, it
     creates that account (optionally with `OWNER_NAME`/`OWNER_EMAIL`)
     and never runs again once any user exists. This is how a fresh
     install gets its first login — don't reintroduce a signup route as
     "the fix" if someone reports being locked out; the fix is setting
     those env vars and restarting against an empty database.

3. **Messaging & Media**:
   - **There is no SMS integration.** `src/lib/sms.ts` (despite the
     filename) only holds the bcrypt OTP hash helpers (`hashOtpCode`/
     `verifyOtpCode`, used by `otp.ts`). Phone-number validation/formatting
     (`validateMozambicanPhone`, `validateGuestPhone`, `formatPhoneNumber`)
     lives in `src/lib/phone.ts`, the one copy shared by the API routes,
     `src/lib/whatsapp.ts` and the client-side bulk import (kept apart from
     `sms.ts` so client bundles don't pull in bcryptjs). The owner's login
     number is Mozambican only; a guest's may be from any country
     (`validateGuestPhone`): a Mozambican one is stored as its 9 digits, any
     other with its country code as `+` and digits (`+351912345678`), and
     `formatPhoneNumber()` turns either into what WhatsApp wants. The Africa's
     Talking `sendSMS()` implementation that used to live in `sms.ts` was
     removed outright (not just unconfigured) once password reset moved to
     email — don't reintroduce an SMS provider as "the fix" for anything;
     there is currently no product feature that needs one.
   - Guest **broadcast** SMS (an `openSMSShare()` client-side `sms:` deep
     link in the Messages tab, alongside WhatsApp) has been removed
     entirely — it was never server-side to begin with, and WhatsApp
     (server-side, below) covers the same need. `SentMessage.channel` is
     now only `"WHATSAPP" | "MANUAL"`; don't reintroduce an `"SMS"`
     channel value or a `sms:` deep-link helper.
   - Guest WhatsApp messages are sent **server-side** through Meta's
     official **WhatsApp Cloud API** (`src/lib/whatsapp.ts`), from the
     couple's own WhatsApp Business number. `META_WHATSAPP_PHONE_NUMBER_ID`
     + `META_WHATSAPP_ACCESS_TOKEN` turn it on; it's optional — blank falls
     back to mock logging, same bypass pattern as `sendEmail()` below, so the
     app works without a WhatsApp channel at all. (It used to go through a
     self-hosted Evolution API instance; that was removed, along with
     everything that only existed because Evolution could send any text: the
     person-like pauses between sends, forwarding failed messages to the
     couple, the daily countdown to the couple, and the editable RSVP-reply
     and thank-you texts. Don't bring them back.)
   - Meta only delivers free text within 24 hours of the person writing to
     the number, so every message goes as one of the couple's **approved
     templates** (`src/lib/whatsapp-templates.ts`: names, named
     variables and bodies must match WhatsApp Manager exactly, language
     `pt_PT`; Meta refuses an empty variable or one with a line break, so
     every value goes through `cleanParam()`):
     `vitana_convite_casamento` (image header, a programme line per moment
     with its map link, confirm/decline quick replies, "Ver convite" URL
     button), `vitana_lembrete_convite`, `vitana_informacao_convidado`
     (table reveal + the day's details), `vitana_confirmacao_presenca`
     (image header), `vitana_recusa_presenca`, `vitana_agradecimento` and
     `vitana_lista_presentes` (the gift list is ready at the shop the couple
     typed in Settings > Lista de Presentes, `Invitation.registryStore`,
     which the invitation's own gift list section also shows, once revealed,
     telling guests to ask the shop for the list in the couple's names;
     sent only on purpose, as `kind: "registry"` on the notify route: from
     the gift-list card at the top of Mensagens › Enviar
     (`RegistryMessageCard`, state from `getRegistrySendState()` in
     `src/lib/guests/registryMessage.ts`: the shop, editable there, what's
     missing, and one "Enviar a N convidados" for everyone who hasn't had it,
     `Guest.registryNotifiedAt`), or from the selection bar's "Lista de
     presentes (N)" for chosen guests, leaving out those who already got it
     (pick a guest group with the Messages tab's group pills,
     `useMessageBuckets()`'s `groupFilter`, then a list, then select all;
     phones have their own "Selecionar todos"; the card follows the chosen
     group too); to
     guests who confirmed or were already reached, never before the
     invitation, and never while the invitation hides the list
     (`showRegistry` off or before `registryRevealDate`); its confirmation
     shows the exact message (`ConfirmModal`'s `preview`);
     `chooseGuestTemplate()` never picks it).
     `sendWhatsAppTemplate()` sends one; `sendWhatsAppText()` (free text) is
     only for replying inside the 24-hour window, e.g. to a button tap.
     The Messages tab (`POST /api/guests/[id]/notify`) picks the template
     from the guest's state (`chooseGuestTemplate()`, via
     `src/lib/whatsapp-guest-template.ts`: the invitation to a guest never
     reached, the reminder once reached, by WhatsApp or by hand, the day's
     details once confirmed) and refuses declined guests (no template). The
     guest drawer's "Reenviar convite" (`resendInvite: true` on the same
     route) sends a guest who hasn't answered the invitation template again,
     image and all, even once reached (for one who lost or never saw it);
     so does the Messages tab's "Reenviar convite (N)" for the guests
     selected in its Sem resposta/Abriram lists (a bulk run,
     `useBulkWhatsAppSend().start(guests, { resendInvite: true })`), while
     its ordinary send still goes as the reminder. "Enviar a todos"
     covers every list but Todos; on Confirmados it sends the day's details,
     only before the event day (from then on the thank-you takes over). The
     single-send modal shows exactly what will go
     (`GET /api/guests/[id]/whatsapp-preview`). The couple can't edit the
     messages in the app: the texts are the templates Meta approved. Sending
     by hand (the export, "marcar como contactado") uses the same template's
     text (`guestMessageText()`), so a guest reads the same thing however it
     reaches them, but for the invitation's map links: by hand it names the places
     instead (`inviteTextByHand()`), so its only link, the one WhatsApp previews, is the
     guest's own. Don't reintroduce editable message texts. The automatic
     reminder, table reveal and thank-you (`/api/cron/*`, via
     `sendAutoGuestMessage()`) send their templates; the thank-you only to
     guests who confirmed. The owner can also send the thank-you by hand,
     from the wedding day on and whatever the automatic setting, with the
     "Enviar agora" on the thank-you notice in Mensagens › Confirmados, or
     to only the ticked guests with that list's selection-bar "Agradecimento
     (N)" (one guest, or the owner as a test; off before the wedding day)
     (`kind: "thank-you"` on the notify route, `canSendThankYouNow()`/
     `canGetThankYou()` in `src/lib/thank-you-notifications.ts`): to confirmed
     guests with a phone not yet thanked, marking `Guest.thankYouNotifiedAt`
     so neither path thanks anyone twice.
   - Nothing goes to guests while an invitation is a draft, since their links
     don't open: the notify route refuses a WhatsApp (409) and the automatic
     messages look only at published invitations. Every bulk send from
     Mensagens confirms first and gets its guests from `planBulkSend()`
     (`src/lib/guests/messageTemplates.ts`), which leaves out, and says so,
     those without a phone, who declined, already thanked, or still
     unanswered but messaged in the last `RSVP_REMINDER_RECENT_CONTACT_DAYS`
     days. "Reenviar convite" and a single send stay the owner's call.
   - A guest can have a second number (`Guest.secondPhone`, "Adicionar outro
     número" in the guest drawer, "Telefone 2" as the last column of the guest
     Excel file), e.g. a wife's and a husband's on one invitation. Every
     WhatsApp message to the guest goes to both, so if one isn't on WhatsApp
     the other still gets it: send with `sendTemplateToGuest()` and log with
     `sentMessageRows()` (`src/lib/whatsapp-guest-send.ts`: one `SentMessage`
     per number, sharing their `createdAt`), never `sendWhatsAppTemplate()` to
     `guest.phone` alone. The guest counts as reached when either number was
     (`lastSend()`), so "Falhou" means neither; the lists mark a number the
     last message didn't reach (`unreachedPhones()`), and the history shows one
     entry per message with each number's result (`mergeSends()`). Buttons work from both
     numbers. `secondPhone` is never set without `phone`
     (`normalizeGuestPhones()`, `src/lib/guest-phones.ts`), so `guest.phone`
     still tells whether there's a number at all. Sending by hand through
     `wa.me` opens only the main one.
   - Header images are drawn wide, 1200×628
     (`src/lib/whatsapp-header-image.tsx`), since WhatsApp crops a template's
     image to about 1.91:1: the invitation's from the guest's image invite,
     the confirmation's from their confirmation card, both in the card's
     look. A template with an image header can't go without one, so a
     failure drawing it fails the send (it shows as failed in the Messages
     tab, to resend). The confirmation card itself (`src/lib/rsvp-card.ts`
     what goes on it + `src/lib/rsvp-card-render.tsx` layout; fonts bundled
     in `public/fonts`) is styled per `Invitation.rsvpCardStyle`
     (`framed`/`photo`; a stored legacy `none` reads as `framed`) and
     `rsvpCardTheme` (`light`/`dark`: an image can't follow each guest's
     light/dark mode like the invite does; colours from the same
     `resolveInviteColors()` as the invite), chosen in Settings with a
     preview from `GET /api/invitations/[id]/rsvp-card`. The portrait card
     can be printed or saved by the owner, as a PNG or an A4 PDF
     (`src/lib/png-to-pdf.ts`, hand-rolled, no PDF library), from the guest
     drawer for any guest, whatever their answer (e.g. confirmed by phone),
     with a preview (`src/components/dashboard/guests/RsvpCardPreview.tsx`),
     via the owner-only `GET /api/guests/[id]/rsvp-card`. Guests never
     download it themselves. The **image invite** (`src/lib/invite-image.ts`)
     is the invitation as one picture per guest, to download or print, in the
     style the couple picks (`Invitation.inviteImageStyle`): `card` (the
     default) is that same card drawn as an invitation — `renderCard()` in
     `src/lib/rsvp-card-render.tsx` with `InviteCardExtras`, which only swaps
     the "Presença confirmada" pill for an invitation pill and adds their
     table (once revealed), the RSVP deadline and their personal link under
     the programme, so the two images look alike; `seal` is its own
     arched-panel design with the couple's initials in a wax seal
     (`src/lib/invite-image-seal.ts`/`invite-image-seal-render.tsx`). Without
     the extras the card draws exactly as before; never change the card's
     own look to suit the invite. The owner can preview/download any
     guest's as PNG or A4 PDF from the guest drawer
     (`GET /api/guests/[id]/invite-image`), and preview a sample in Settings
     (`GET /api/invitations/[id]/invite-image`).
   - The dashboard's "Exportar PDF" (`KeepsakeDownloadButton`, in the
     overview's hero) downloads the whole invitation as an A4 keepsake PDF
     (`GET /api/invitations/[id]/keepsake`, owner-only): its opening (the
     confirmation card's own, `Invitation`/`FramedPhoto` from
     `rsvp-card-render.tsx`), programme, story, gallery, closing photo and
     note, and every approved mural message (a shared mural's too, and even
     with the mural turned off; other hidden sections are left out), in the
     card's colours and theme. `src/lib/keepsake.ts` decides what goes on
     which page (messages by estimated height), `keepsake-render.tsx` draws
     each page with next/og and makes it a JPEG with sharp, and
     `jpegPagesToPdf()` (`png-to-pdf.ts`) puts them in the PDF. Emoji are
     dropped from its texts: only the bundled Latin fonts are there, and an
     instance may have no internet to fetch emoji images.
   - Guests answer with the invitation's or reminder's buttons, or the RSVP
     form. A tap reaches the public `POST /api/whatsapp/webhook` (signed with
     `META_WHATSAPP_APP_SECRET`; `GET` answers Meta's verification with
     `META_WHATSAPP_VERIFY_TOKEN`), which records the answer like the RSVP
     form, only from the guest's own number
     (`src/lib/whatsapp-rsvp-buttons.ts`). Either way the guest gets the
     confirmation or refusal template (`src/lib/rsvp-reply.ts`) unless the
     couple turned replies off. The reply is sent straight away; only when
     that fails does it ask Meta whether WhatsApp itself is down (an expired
     token, a disconnected number), and then the reply isn't failed: it's
     kept in `QueuedRsvpReply` (`src/lib/rsvp-reply-queue.ts`) and sent once
     WhatsApp is back, by `POST /api/cron/rsvp-replies`, the next reply that
     goes through, or the owner's "Enviar agora" in the Messages tab
     (`RsvpReplyQueueNotice`). A reply whose guest has changed their answer
     since is dropped. With WhatsApp not set up at all, nothing is queued.
     The owner can resend that reply to any guest who answered, whenever
     and whatever the automatic-reply setting: one at a time from the guest
     drawer (`POST /api/guests/[id]/rsvp-reply`, sent now or queued), or
     several from the Messages tab's Confirmados list
     (`POST /api/invitations/[id]/rsvp-replies/resend`, always through the
     queue).
   - Meta accepting a message isn't delivering it: a message is logged SENT
     when Meta accepts it, and a delivery failure Meta reports later (a
     number not on WhatsApp, template variables that don't match the
     approved ones, the number's daily limit of new conversations) arrives
     as a `failed` status on the same webhook, which turns that
     `SentMessage` (by `messageId`) to FAILED (`src/lib/whatsapp-delivery.ts`),
     so the guest shows under "Falhou" in the Messages tab to fix and
     resend. The `sms:` deep-link approach (`openSMSShare`) was removed. A
     `wa.me` link is used in one place only: on an instance whose WhatsApp
     Cloud API isn't set up, the Messages tab's "Enviar" opens the owner's own
     WhatsApp with the guest's text and link ready (`whatsAppShareUrl()`,
     `src/lib/whatsapp-share.ts`), asks "Enviou?" and logs it as MANUAL on a yes. A text sent by hand
     goes through `forSendingByHand()` (`messageTemplates.ts`), which puts the
     guest's link where the template points at its buttons.
   - Transactional email via **SMTP** (`src/lib/email.ts`, `nodemailer`),
     using whatever mail account the owner configures
     (`SMTP_HOST`/`SMTP_PORT`/`SMTP_USER`/`SMTP_PASSWORD`/`SMTP_FROM`) —
     no third-party email vendor is baked in. Falls back to
     console-logging the email locally when SMTP isn't fully configured;
     this is an intentionally optional channel (only used for password
     reset), and the app works fine with it left unset.
   - Images/media upload to **any S3-compatible object storage**
     (`src/lib/storage.ts`, `src/app/api/upload/`) via `@aws-sdk/client-s3`
     — Cloudflare R2, MinIO, Backblaze B2, DigitalOcean Spaces, AWS S3
     itself, whatever the owner already has. Configured via
     `S3_ENDPOINT`/`S3_BUCKET_NAME`/`S3_ACCESS_KEY_ID`/
     `S3_SECRET_ACCESS_KEY`/`S3_REGION`/`S3_PUBLIC_URL`. Unlike the other
     channels above, this one is **not optional** — there's no bypass;
     uploads fail outright without it.
   - Photos frame themselves: `uploadFramedPhoto()` (`src/lib/photo-upload.ts`)
     finds the faces in the owner's own browser (`src/lib/face-detect.ts`,
     `@vladmandic/face-api`, loaded only then, its model in
     `public/face-model`; the photo goes nowhere else) and saves the focus point
     that keeps them in view (`src/lib/photo-framing.ts`), or none when it finds
     no face or fails. The cover, story, gallery and closing photos upload like
     that with no window; only the bride's and groom's square photos open
     `ImageCropModal`, already on the face, and it can't leave part of the
     square empty. Afterwards the owner drags the photo inside frames shaped
     like the guests' screens (`CoverFocusPicker`). Don't bring back a "focus
     point" to tap, or a crop window for the other photos.
   - Every photo uploaded to storage also gets an 800px WebP **small copy**
     next to it (`abc.jpg` → `abc.w800.webp`, `src/lib/photo-variants.ts`),
     made at upload and, for older photos, once at boot
     (`migration.smallPhotos`). The invitation loads it where photos are
     drawn small (`<SmallPhoto>`), falling back to the original; deleting a
     photo deletes its copy. No database field: the name says where it is.
   - A guest's visit is counted by their browser (`useCountGuestOpen` →
     `POST /api/guests/[id]/opened`), once per tab session, never when the
     server renders the page: link previews and reloads would count. Not
     the owner, not bots (`src/lib/link-preview-bot.ts`). Sets
     `Guest.openedCount` and `lastOpenedAt`.
   - The mural (`Message`, `/api/messages`) belongs to one invitation, but with
     `Invitation.shareGuestbook` on (Settings > Mural de Felicitações, off by
     default, offered once the owner has another invitation) it shows the
     messages of every invitation of theirs that also has it on, e.g. Sábado
     and Domingo: guests see the approved ones of the published ones, the
     owner's Mural page lists them all labelled with the invitation each was
     written on, and "Aprovar todas" covers them
     (`guestbookInvitationIds()`, `src/lib/guestbook-sharing.ts`). Each
     message stays on the invitation it was written on (its moderation
     setting, deleted with it), so turning it off splits the murals again.
   - With `Invitation.askCompanionNames` on (Settings > Confirmar Presença,
     off by default), a guest invited for more than one person can name the
     others when they confirm: up to `count - 1` names, optional, stored as a
     JSON array in `Guest.companionNames` (`src/lib/companion-names.ts`).
     The owner can type or fix them in the guest drawer (Mais opções)
     whatever the setting; with it on, the guest sees those names on the
     RSVP form to confirm as they are, fix or remove. Both edit them with
     `src/components/ui/NameChipsInput.tsx` (one field, a chip per name).
     The guest list shows them under the guest's name ("com Rui, Sara e
     mais 2", `companionsLine()`), its search matches them, its "Faltam nomes
     de acompanhantes" filter lists who isn't fully named
     (`isMissingCompanionNames()`), and the printed guest list names
     everyone. The public RSVP PUT refuses the names while the setting is
     off; `count` stays the couple's to set.
   - With `Invitation.askAttendingCount` on (Settings > Confirmar Presença,
     off by default), a guest invited for more than one person can confirm
     for fewer ("Quantos vêm?", from 1 to `count`, never more), stored in
     `Guest.attendingCount` (null = everyone; the owner can set it in the
     guest drawer whatever the setting). Anything that adds up people who'll
     be there goes through `peopleComing()` (`src/lib/guests/attending.ts`):
     the headcounts (`countPeople()` counts the seats given up as declined,
     so the four numbers still add up), seats at a table (`seatsTaken()`),
     the confirmation card, the printed list and the guest's calendar entry.
     The companion names then have room for `peopleComing() - 1`, on the
     RSVP form, in the guest drawer and in the "Faltam nomes" filter. The
     public RSVP PUT refuses `attendingCount` while the setting is off.
     The guest list's "Vêm menos do que convidados" filter lists who
     confirmed for fewer.
   - Both also travel through the guest Excel file
     (`src/lib/guests/bulkImportParsing.ts`): its columns "Vêm"
     (blank = everyone) and "Acompanhantes" (comma-separated), are exported
     and read back on import (a file without them changes neither), and the
     "Gestão de Mesas"/"Painel" formulas count like `peopleComing()`/
     `seatsTaken()` (not who declined, only who's coming). The
     `demo-marfim` demo turns both settings on, and its RSVP form alone gets
     a sample party (`demoRsvpGuest()`) to show them.

3a. **Invitation types** (`src/lib/invitation-types.ts`):
   - `Invitation.type` is `"wedding"` (the default; anything unknown reads as
     one) or `"birthday"`, chosen at creation ("O que vai celebrar?" in
     `InvitationWizard`, or `?tipo=aniversario`) and never changed after.
     A birthday has `honoreeName`, `honoreePronoun` (`ela`/`ele`, for "da/do"),
     `honoreeAge` and an optional `hostsLine` ("Com carinho, …"), leaves the
     bride/groom names empty, starts on `boneca` (her) or `safari` (him) for a child, without the note about children (`isChildAge()`), or `disco-de-ouro`
     from 13 or with no age (`forType: "birthday"`; `templatesFor()` keeps each type's templates apart) with the
     couple-only sections off, and an RSVP deadline the day before the party
     (`birthdayRsvpDeadline()`). Every birthday template starts a new invitation on
     the "Real" (`regal`) or "Editorial" page layout, or on a world of its own
     (`isWorld()`), never the classic one: the regal and world templates by their own look, `festa` (editorial), `noite-de-festa` and
     `livro-de-historias` (regal) through `starter.options.layout`, since their own
     look stays classic for the invitations already on them. Its photo is the cover image. The owner picks
     its "Modelo" when creating it and in Settings > Modelo e estilo:
     `festa`, or `noite-de-festa` ("Noite de Festa": navy and gold, opens dark,
     floating balloons, `decoration: "balloons"`, `FloatingBalloons.tsx`). A birthday can also pick the "Balões a voar" special effect
     (`specialEffect: "balloons"`, `RisingBalloons.tsx`, drawn by `InviteClient`
     in place of `SpecialEffects`): shaded, real-looking balloons let go when the
     guest opens the invitation (a release, a few stragglers, then nothing within
     about a minute) and again when they confirm, behind the page's content
     (`zIndex: -1`, never over text or buttons), in the invitation's colours plus
     party colours that show on its background and aren't near-twins of them
     (`balloonColours()`). It hides the flat "Balões nos lados" decoration on the
     page while it's on, and isn't shown with reduced motion. A wedding offers only
     petals and confetti.
   - A wedding's parents (Settings > Secções > "Pais & Bênção") are laid out by
     `parentRows()` (`src/lib/parents.ts`) on the page, the card images and the
     keepsake: groom's side | bride's side, one centred column when only one family
     is named, and no blessing line at all without a name.
   - Anything that names the event goes through the type-aware helpers
     (`invitationNames()`, `eventName()`, `inviteTitle()`,
     `formatCoupleFirstNames()`, `coupleInitials()` in `couple-names.ts`, and
     the texts in `invitation-types.ts`), never `brideName`/`groomName`
     directly, so a birthday never says "noivos" or "casamento". Settings shows only
     what the event's type has: "O Casal" and "Pais & Bênção" are a wedding's (a
     birthday keeps the latter only while its guests already see a name there), and a
     birthday's photo shape is in Modelo e estilo. The same goes for
     what the owner reads in Settings, hints in empty fields included
     (`birthday-words.test.tsx`), the calendar styles (`calendarMessageVariants()`)
     and what a cleared text goes back to (`birthdayWords()`).
   - A birthday sends its own approved WhatsApp templates
     (`vitana_convite_aniversario`, `vitana_lembrete_aniversario`,
     `vitana_confirmacao_aniversario`, `vitana_recusa_aniversario`,
     `vitana_agradecimento_aniversario`), which every template function in
     `whatsapp-templates.ts` picks by type: `{{festa}}` ("1.º aniversário da
     Ayla", `birthdayOccasion()`) in place of `{{casal}}`, the programme on
     one line, `{{programa}}` (`birthdayProgramme()`), in place of the three
     `{{momento_N}}`. The invitation opens with who invites and the verb that
     agrees with them, `{{quem_convida}}` (`hostsClause()`: "Luísa e Benjamim
     têm", "Luísa tem", since a template can't switch its own words), and its
     `{{festa}}` names the relationship when the owner chose one
     (`Invitation.honoreeRelation`, "Parentesco" in
     Settings: "1.º aniversário do seu filho Elon Chambule", "do seu marido
     Benjamim", or "seu 40.º aniversário" with "proprio", the honoree inviting
     to their own birthday; `invitationOccasion()`). The reminder and thank-you say
     `{{anfitrioes}}` (`onBehalfOf()`: "Quem convida" with its "de" already
     contracted, "dos pais da Ayla", else "da família da Ayla"), never "seu
     filho", which there could read as the guest's. The table/details message stays
     `vitana_informacao_convidado` (its wording is a variable); there is no
     gift-list message. What to submit in WhatsApp Manager is in
     `docs/whatsapp-birthday-templates.md`, which must match
     `TEMPLATE_BODIES` exactly. A new type gets WhatsApp only once it's in
     `WHATSAPP_TEMPLATE_TYPES` (`canSendWhatsAppTemplates()`, the crons'
     filter) with its own set; until then the routes refuse with
     `WHATSAPP_NOT_FOR_TYPE`. RSVP, the guest list, tables and the mural work
     as for a wedding.

4. **Directory Taxonomy**:
   - `src/app/` — Next.js App Router routes (the trimmed public landing
     page, `/login`, `/onboarding`, `/dashboard/**` the owner's
     authenticated dashboard, `/api/**` route handlers). There is no admin
     surface. Guest-facing invite links are two-level, human-readable
     slugs (`/{eventSlug}/{guestSlug}`, e.g. `/sabado/ana-silva-yeuejhjs`) — not
     `/invite/[id]?g=...` — since the owner can have more than one
     invitation (e.g. a two-day wedding). `eventSlug` is generated once
     from the invitation's title at creation (editable afterwards in
     Settings > Avançado, see `src/lib/generateEventSlug.ts`); `guestSlug`
     is generated once from the guest's name (or a custom link the owner
     types) at creation, **plus a random 8-letter code** so nobody can open
     a guest's invitation (and answer for them) just by knowing their name,
     and is unique per invitation, not globally (see `src/lib/slug.ts`,
     `src/lib/random-code.ts` and `src/lib/guests/generateGuestSlug.ts`).
     Every guest link the app makes or changes gets the code; don't add a
     path that writes a bare-name slug. Guests from before the code existed
     whose link may already be out (opened, or sent a message) kept their
     bare-name link — a one-time boot step in `src/lib/db.ts` gave the
     code to everyone else. Neither slug is ever regenerated on rename, so
     already-shared links keep working. `src/app/[eventSlug]/
     page.tsx` handles only the reserved demo slugs (`demo`,
     `demo-onyx`, etc. — the public sample invitations);
     `src/app/[eventSlug]/[guestSlug]/page.tsx` resolves a real invitation
     by its slug and then either a real guest or `preview-{previewCode}`
     (an unpersonalized view of that invitation, shareable and viewable by
     anyone with the link — logged in or not, published or still a draft —
     so the owner can send it to the other partner or anyone else for
     review before publishing). `Invitation.previewCode` is random, so the
     preview can't be guessed from the event slug; it's owner-only
     (`hideOwnerOnlyFields()` in `src/lib/db-utils.ts` strips it from
     everything guests get) and links are built with `invitePreviewPath()`
     (`src/lib/preview-link.ts`).
     The old bare `/{eventSlug}/preview` 404s.
   - `src/components/invite/` — public invitation-facing sections
     (Splash, Guestbook, Registry, RsvpSection, seating chart, etc.),
     composed by `src/app/[eventSlug]/InviteClient.tsx`.
   - `src/components/dashboard/` — authenticated dashboard UI, with
     `guests/` and `guests/messages/` holding the guest-management and
     mass-messaging components (a searchable/filterable bucketed list UI,
     not the swipeable "Broadcast" card queue this section used to
     describe — that UI and its hooks were replaced and no longer
     exist).
   - `src/components/auth/` + `src/hooks/auth/` — the login page's
     pieces: `SignInForm` (`useSignIn`) and the three-step
     `ResetPasswordForm` (`usePasswordReset`), with the OTP boxes and
     resend countdown. `src/app/login/page.tsx` only switches between the
     two; the `?next=` redirect after login goes through `safeNextPath()`
     (`src/lib/safe-next-path.ts`), which never leaves the site.
   - `src/hooks/guests/` — extracted stateful logic for the guest/
     messages area (`useMessageBuckets`, `useMessageSelection`,
     `useSendMessage`, `useBulkImport`, `useGuestCrud`,
     `useGuestFilters`, `useGuestDrawer`, `useGuestRowActions`). This is the
     established pattern for pulling business logic out of page
     components — follow it for new stateful logic rather than growing
     another god component.
   - `src/lib/` — server/client-shared utilities and the client-side data
     API (`invitations.ts`, `users.ts` are `fetch()` wrappers, not direct
     Prisma access — Prisma is only imported from `src/lib/db.ts` and API
     route handlers). The public demo invitations (`DEMO_INVITATIONS`,
     the old demo slugs that redirect, the demo guestbook kept in
     `sessionStorage`) live in `demo-invitations.ts`, apart from those
     wrappers. Anything that shows or copies a demo's date reads the demo through
     `getDemoInvitation()`/`upcomingDemo()`, which keep it in the future.
   - `src/app/page.tsx` depends on `INSTANCE_MODE` (§1a): the brand
     site's landing page (hero, features, FAQ and a contact CTA; no login
     link, pricing or signup funnel) in marketing mode, or the minimal
     personal-link page in couple mode. `PlatformConfig` is a generic KV
     table; its old SaaS-era uses (`/api/config`, `config-defaults.ts`,
     `notifyAdmins()`) were removed, and its uses now are marking
     one-time boot migrations as done (`migration.guestLinkCodes`, see
     `src/lib/db.ts`) and the payment numbers (`payment.accounts`, §1a, Plans).

5. **Testing & Linting**:
   - `npx tsc --noEmit` — type-check. `next.config.ts`'s
     `typescript.ignoreBuildErrors` is `false`, so `next build` also
     genuinely gates on type errors (not just this). Next's own
     type-check is stricter than bare `tsc` in one specific way worth
     knowing: a `layout.tsx`/`page.tsx`/`route.ts` file may only export
     a small whitelist of fields (default export, `metadata`, etc.) — if
     a route file needs to export something else (e.g. a context
     accessor hook), put it in a sibling module instead, per the
     `GuestContext.ts`/`SettingsContext.ts` pattern above. Don't
     reintroduce `ignoreBuildErrors: true` to route around this.
   - `npm run lint` — ESLint (flat config, `eslint.config.mjs`); the
     repo currently carries pre-existing lint debt (mostly
     `@typescript-eslint/no-explicit-any` and unused-import warnings) —
     don't feel obligated to fix unrelated pre-existing warnings in files
     you touch only in passing, but don't add new ones either.
   - `npm run test` (`vitest run`) — a real automated test suite exists
     (Vitest, two projects: `node` for `src/lib/**`/`src/app/api/**`,
     `jsdom` for `src/hooks/**`/`src/components/**`). Run it alongside
     `tsc`/`lint` as a normal part of verifying changes.
   - `npm run test:e2e` (Playwright, `e2e/`, `playwright.config.ts`) —
     checks that nothing is wider than a phone screen (320px and 375px):
     every demo invitation, a real guest invitation in each layout, and
     every dashboard page. It starts its own dev server on port 3100
     against a throwaway SQLite database (`e2e.db`, recreated each run)
     with a test owner account, and blanks the PostHog/WhatsApp/SMTP/S3
     env vars so a run never reaches real services. Stop any `npm run dev`
     first (Next allows one dev server per folder). Invitations hide
     horizontal overflow on their root, so for them the check looks for
     text, controls and photos cut off at the screen edge rather than page
     scroll (decoration that bleeds on purpose, like falling petals or the
     splash's zooming background, is ignored). Demo photos are answered in
     the browser with placeholder images, so galleries render without the
     network; it also opens each gallery's lightbox, steps to the next
     photo with the arrow and with a swipe, closes it, then reopens it
     from the keyboard (Enter on a photo, Escape to close, focus back on
     the photo). It also checks that every cropped photo keeps its top in
     view. Run it for any layout/CSS change; add new
     dashboard pages to its list (in `e2e/owner-invitation.spec.ts`).
     The specs share `e2e/helpers.ts`: `demos.spec.ts` runs its tests in
     parallel, `owner-invitation.spec.ts` in order (its tests share one
     invitation), three workers against the one dev server.
   - CI (`.github/workflows/ci.yml`) runs type-check, lint, unit tests and
     the e2e suite on every pull request and on main. Keep them green; a
     PR isn't done while CI is red.
   - For manual/UI verification: `npm run dev -- --webpack` (Turbopack
     has no native bindings on Windows x64 — it silently falls back to
     WASM and currently errors out; the webpack flag is required there).
   - There is no Python in this repo: no `pytest`, Ruff or `uv`.

5a. **Design skills** (`.claude/skills/impeccable`, `.claude/skills/taste-skill`,
   vendored from `pbakaus/impeccable` and `Leonxlnx/taste-skill`) are for
   design judgement only; the rules in this file win wherever they disagree:
   inline styles (no Tailwind classes, no starter HTML or copied skill assets
   in the app), existing templates never restyled (§6), and the phone-width
   e2e check (§5) for any layout change. Update them by copying the
   upstream folder over the old one.

6. **Templates (`src/lib/templates.ts`) are live designs — never restyle an
   existing one.** Couples' real invitations reference templates by id, and
   anything the invitation doesn't override (layout, photo shape, border,
   effect, fonts, colors) comes from the template at render time — e.g.
   `resolveLayout()` treats an invitation's legacy `layout: "centered"` as
   "follow the template". So changing an existing template's look silently
   changes every live invitation that uses it (this happened in #93, which
   moved existing templates onto new layouts). Enhance existing templates
   only in ways that don't change how their invitations look (e.g. display
   names); ship a new look — a new layout, palette or pattern — as a **new
   template id**. `src/lib/templates.test.ts` pins the existing templates to
   the classic layout.
   A template may also carry its own light palette (`lightColors`, used when
   a Dark template is shown light, or `darkColors` when a light one is
   shown dark; a light template with `darkColors` also opens dark on a
   dark-mode phone, `useInviteTheme()`), a theme it opens in (`defaultTheme`, the
   guest can still switch) and `colors.onPrimary`/`colors.splash` (text on its
   buttons, its cover background), plus `nav`, `label`, `track`, `disabled` and
   `ageGold` (the nav bar, form labels, hairlines, a disabled button, the
   birthday age's gradient; only Lilás e Ouro Rosa's dark palette sets them)
   and `styles.countdownTick` (`'sparkles'`: the RSVP countdown, `Countdown.tsx`,
   is made fun: each number bounces in as it ticks and throws the template's
   four-point stars out of its top, a pop every second, a bigger spray when a
   minute, hour or day rolls over, and a burst all round when the guest taps
   a number; the pop and spray only go up and sideways, never onto the
   labels. Nothing off screen, in a hidden tab or while an RSVP field has
   focus, and with reduced motion nothing moves and one star rests by the
   seconds; only Lilás e Ouro Rosa sets it. A deliberate change to that
   template's live invitations, asked for by the owner); all optional, so
   templates without them draw as before. Under reduced motion every
   template's countdown numbers stop flipping and glowing.
   `colors.onFill` is the same for text on the main colour where older
   templates always have white (the clean cover's button, the timeline's last
   dot, a demo's own button).
   **Templates built around features** (`Template.setup`: `revista`,
   `portas-do-jardim`, `album`, `vitana-casamentos`, `nossa-capulana`, and `livro-de-historias`,
   `vitana-aniversarios`, `otaku`, `futebol`, `boneca`, `safari` and `disco-de-ouro` for birthdays) also
   choose the cover, the cover photo's moment, the gallery and the programme. Picking one copies those into the invitation as its own
   settings (`templateStart()` at
   creation, `switchTemplate()` when changing, `src/lib/template-setup.ts`),
   so the owner can change any of them after; changing template takes back
   what the old one set, never what the owner changed since, nor photos or
   colours. Every template also copies its photo shape, border and effect that
   way, and its `starter`: options its demo shows off, words that suit it and
   (new invitations only) which sections show and, on a birthday, a programme. A `starter` is
   only ever copied, never read when drawing, so unlike `setup` an existing
   template may get one. **An invitation must be good untouched**: clients
   don't change things, so what a template gives is final-quality words true
   for anyone, never a made-up fact a guest would act on (no venue, map or
   account; hours are a guess the couple corrects). `switchTemplate()` replaces
   only generic words or the last template's, never typed ones. **Demos start
   from `templateStart()`** and show nothing picking the template wouldn't
   give, and no two wedding demos show the same cover, gallery or extra
   (`template-setup.test.ts` checks both). Copying a demo leaves its sample
   accounts out. A person without a photo shows their initial in the frame. Anything that changes an invitation's template goes through
   those two. Never add a `setup` to a template that already exists. Each
   offered template has an `about` line saying what sets it apart, shown in
   the galleries and pickers.
   **Improving an older template without touching live invitations** goes
   through per-invitation settings its `starter` turns on, never the template's
   own look: `openTheme` (`dark`/`light`/`device`, null = as before; new Mpingo
   Real invitations open black, with `openThemeColors` making the gold and its
   buttons readable only for invitations that carry the setting; new Noite de Festa ones carry it too, with the clean cover, as the envelope's seal hid the name) and
   `openingNames` (names, date and place on the classic layout's first screen),
   both in Settings > Modelo e estilo. `easyReading` ("Leitura mais fácil",
   the same place) is for every template: `templateStart()` turns it on for all
   new invitations, `switchTemplate()` never touches it, and invitations from
   before it keep their look. It gives bigger small print and tap targets, a
   two-column mosaic on phones (`.invite-easy` in `invite.css`).
   `compactOpening` ("Abertura sem espaço vazio") follows the same rule, for the
   classic and card layouts: their first screen is only as tall as its text, so
   the photos follow on it instead of after a mostly empty screen.
   `giftsFirst` ("Lista antes das felicitações", in Settings > Lista de
   Presentes) follows it too: the gift list comes before the Felicitações
   (`orderedInviteSections()` and `InviteClient.tsx` must agree), as one list
   (`GiftListing.tsx`) instead of a card for each gift; the magazine layout
   keeps its own listing.
   **What every invitation gets, those already sent included** (asked for by the
   owner; `.invite-page` in `invite.css`): never a new look, only what stops a
   guest from reading, tapping or answering. Text, small print and button
   words under 3:1 on their background are moved to 4.5:1
   (`resolveInviteColors()`, `src/lib/contrast.ts`; a template's
   `openThemeColors` stand in when its main colour can't be read and the couple
   chose no colours), so the card images and the keepsake follow too. The
   envelope's card is blank until the seal breaks, with the couple's names above
   it when it's addressed to a guest, and it opens from anywhere on it. The
   floating buttons step aside while the guest scrolls down
   (`useHideWhileReading()`), and "A Minha Mesa" also over the answer's card and
   for whoever declined. A tap before the page's code has loaded is kept and
   answered with "A abrir…" (`EarlyTap`, `src/lib/early-tap.ts`: mark whatever
   opens a cover with `.splash-open-btn` or `data-opens-invite`). From the second
   visit in the same browser a guest's cover only fades, under a second
   (`useSplashOpening()`; never the owner's or a demo's), and one who confirmed
   finds "Ver local e horas" under their name. The bar's last item goes to the
   answer's own card (`#rsvp-card`), which asks first and explains after, says
   above the button why an answer wasn't saved, and once confirmed shows the first
   moment, its place and map (`src/lib/first-moment.ts`). A gift account's number
   says "Copiado" only when it was (`CopyNumberButton`). Demos never start their
   music by themselves. With reduced motion nothing loops.
   Each wedding template's `starter` has its
   own welcome `message`. The cards on `/templates` and `/demos` show two real
   screens of each demo (`DemoScreens.tsx`, `public/demo-art/ecras`): after
   changing a demo or its template's look, redraw them with
   `node scripts/demo-screens.mjs http://localhost:3000`. Each wedding demo has
   its own drawn couple (`public/demo-art/casais`, `node scripts/demo-couples.mjs`).
   A template with a `setup` also gets, whatever its settings: its own text
   colours instead of white over the washed cover photo (`CoverProps.whiteInk`),
   and petals or balloons kept to the sides of the page, behind its content
   (`edges` on `SpecialEffects`/`RisingBalloons`), mural avatars in its own colour,
   and white never used on the photo in the dark either. Older templates keep both as
   they were.
   `revista` has a page layout of its own, `magazine` (`src/lib/layouts.ts`,
   weddings only; drawn by `src/components/invite/magazine/` and the
   `.invite-magazine`/`.mag-*` rules at the end of `invite.css`): square
   corners, ruled lists, everything on the left edge, a page of the main colour
   in place of the drawn couple, and the RSVP as a cut-out coupon. Its fonts
   are Bodoni Moda (bundled in `public/fonts` for the card images too) and
   Archivo. It ignores `programAlignment`.
   **Vitana's own two** wear the brand's colours (crimson `#CA1640`, white, ink;
   `#F5708F` in the dark), each with a layout and a cover of its own, one idea
   from start to end. `vitana-casamentos` is one thread ("dar o nó", layout
   `thread`, `src/components/invite/thread/`): the guest ties it into a heart
   (cover `knot`), it runs from the screen's edge through the programme's knots,
   photos hang from it (gallery `string`) and it ends as the outline of the
   answer's card, whose loose heart is tied when the guest confirms. The heart is
   only for those two places; no thread under titles, no shadows, and its calendar
   uses the template's own two fonts. `vitana-aniversarios` is the cake (layout `candles`,
   `src/components/invite/candles/`): the age as number candles the guest blows out
   (cover `candle`; three plain candles without an age), icing dripping down the
   page, the programme as its tiers, the photos on plates (gallery `plates`). The cake keeps its colours in the
   dark (`iceColour()`, `creamColour()`). Blown out on the cover, the candles stay out
   (`AgeCandles out`); only the programme's cake is lit. Icing and lit candles are for the cover, the
   welcome, the cake and the calendar's day, nowhere else: the answer is a slice kept for the guest
   (`CakeSlice`, a flag in it on a yes), the form a card with a doily's edge. Its confetti is sprinkles
   let go once (`CakeSprinkles`). Both start without the answer's countdown: the
   calendar already counts the days. `layoutFor()` keeps each layout to its kind
   of event, as `Splash` does the covers. Both covers finish their gesture before
   fading (`GESTURE_MS`, `useSplashOpening()`), and in all eight of these templates the page already
   stands behind the cover as it fades, never an empty screen between (`shown`, `InviteClient`; older
   layouts keep their own arrival), and large areas of the main colour
   under white text go through `deepForWhite()` (`contrast.ts`). The id `vitana` is
   another, retired template.
   `otaku` (birthdays) is a manga of the guest of honour's own (layout `panels`,
   `src/components/invite/panels/`; cover `slash`, a volume the tap cuts in two;
   gallery `panels`): ink frames cut at a slant, speed lines, one spot colour
   (`accent`, the yellow, kept whatever main colour is chosen), nothing rounded
   but the speech bubbles (the hosts' words, and each mural message). It opens on a
   close-up of the cover photo, never the cover again. Its fonts are Dela Gothic One (bundled for the card
   images too) and M PLUS 1. Never a series' characters or logos, nor Japanese
   lettering as decoration; say "mangá" (a "manga" is a mango or a sleeve). Its
   demo's drawings are `scripts/demo-otaku.mjs`.
   `futebol` (birthdays, a child's or a grown-up's) is a match (layout `pitch`,
   `src/components/invite/pitch/`; cover `penalty`, the tap scores and "GOLO!"
   fills the screen; gallery `stickers`): the name and age on the back of a shirt
   on the centre circle, the programme on the tactics board. The main colour is the
   team's: `resolveInviteColors()` keeps it as picked in `team` (only a template
   with `colors.team` gets it) for filled areas, with lettering from `onShirt()`,
   while `primary` is still corrected for text. The answer's card is grass too, in
   chalk white (`onGrass()`). Never a club's name, crest or
   player. Its demo's drawings are `scripts/demo-futebol.mjs`.
   `boneca` (birthdays, a girl's or a grown-up's pink party) is a toy box of our own
   (layout `toybox`, `src/components/invite/toybox/`; cover `bow`, the tap pulls it and the
   front swings open; gallery `booth`): she is in the window, then closer in the hand mirror of the
   tray inside, whose hollows also hold the age, the day and the hour; the programme is a
   wardrobe, the answer the box's tag, printed in white on the box in either theme
   (`onBox()`). Everything pale is made from the main colour (`satin()`, `Template.tintedPage`), so a
   blue box has no pink in it. Never a brand's name, logo, lettering or doll. Its demo's drawings are
   `scripts/demo-boneca.mjs`.
   `safari`, `nossa-capulana` and `disco-de-ouro` share `bold.ts`: `boldColour()` is their
   one colour for large areas (the main colour, dark enough for white, the same in both
   themes; `--bold` in `invite.css`) and `onBold()` the answer's card on it. `isWorld()`
   (`layouts.ts`) is true for the layouts that are one world from end to end (`.invite-world`):
   add a new one there instead of growing chains of `layout === …`. That goes for the shared
   parts too, in all eight of these templates: the calendar's day (`dayMark()`), the answer's card
   (its title answers back once the guest did, `ANSWERED` in `RsvpSection`; `RsvpProps`: slice, tent, bow, record, a goal the ball goes into on a yes, `otaku`'s big scene in ink) and
   the message form (`invite.css`: note pad, envelope, cassette, clipboard, a card with a doily's edge, one pegged to the thread, which ends in a knot under the last message)
   are each a thing from their world, never the plain outlined card. A line round a card is
   `lineColour()` (`--line`), which shows in the dark; the opening screen shows the cover's photo
   closer (`closeUp()`, only with a focus point), never the same picture twice.
   **They belong here**: every template says Mozambique and Africa in what it draws and in its
   demo, as part of its idea and never as a flag or a stereotype: capulana skirts, a palm basket
   and a grandmother's rag doll in `boneca`, embondeiros and our own parks in `safari`, tufo and
   Ilha in `nossa-capulana`, marrabenta and timbila in `disco-de-ouro`,
   missangas on the thread in `vitana-casamentos` (at each moment, on the day, beside each message), a
   capulana's border round the cake's tiers in `vitana-aniversarios`, its print as the screentone in
   `otaku` (and a chapa and the last badjia in the demo), the supporters at the rail with their
   capulanas in the team's colour in `futebol` (`Supporters.tsx`) (and a xingufo, the ball made of rags). Real places and customs
   have to be right. A `starter` only gets what's true for anyone.
   `safari` (birthdays, layout `trail`, `src/components/invite/trail/`; cover `binoculars`,
   the tap brings them close; gallery `fieldnotes`): the photo is in the sun over the
   savanna, a signpost says age and day, an animal waits at each moment, the answer is a
   tent. Its animals (`trail/animals.ts`) are also the demo's (`scripts/demo-safari.mjs`).
   `nossa-capulana` (weddings, a lobolo too, layout `cloth`, `src/components/invite/cloth/`;
   cover `wrap`, two cloths unfold; gallery `patchwork`): the prints (`cloth/prints.ts`) are
   our own, never a maker's, and take the main colour as their ground, one loud to every two woven
   in their ground's own shades (`momentPrint()`); the couple are in diamonds with a woven border; `ClothPanel`
   replaces the drawn couple. The id `capulana` is another, retired template.
   `disco-de-ouro` (birthdays, from the teens up, layout `vinyl`,
   `src/components/invite/vinyl/`; cover `record`, the tap puts the needle down as the music
   starts; gallery `sleeves`): the photo pressed in gold into a framed record with an engraved plate,
   the programme as sides A and B (B only from four moments). Never an artist's or a
   label's name. Its demo's drawings are `scripts/demo-disco.mjs`.
   Corner flowers (`styles.decoration: 'flowers'`, drawn by
   `src/components/invite/FloralCorners.tsx`) follow the same rule: only the
   `marfim` and `portas-do-jardim` templates have them by default; any other invitation gets them
   only when the couple picks "Flores nos cantos" in Settings > Modelo e
   estilo (`Invitation.decoration`, null = follow the template).
   The same goes for the other optional extras, which are per-invitation
   settings, all off by default (validation in `src/lib/invite-options.ts`):
   the wax-seal cover (`splashStyle: "seal"`, `WaxSeal.tsx`), the cover photo
   shown sharp for a moment after the envelope/clean/seal cover opens
   (`splashReveal`, `CoverPhotoReveal.tsx`), the calendar
   date with a countdown (`dateStyle: "calendar"`, `CalendarDate.tsx`; new
   invitations start with it on every template, `templateStart()`, and
   `switchTemplate()` turns it on unless the owner chose "Texto simples",
   stored as `"text"`), the
   program timeline (`programStyle: "timeline"`) and its per-moment "como
   chegar" note (`ProgramItem.directions`), a verse (`verseText`/`verseRef`,
   `VerseLine.tsx`), a note under the programme (`programNote`, e.g. "Vamos ter
   muitas brincadeiras para pais e crianças.", Settings > Secções > Programa),
   a note from the couple (`coupleNote`, `CoupleNote.tsx`), a dress code
   (`dressCode`, e.g. "Smart Casual", `DressCode.tsx`, under the programme or on
   its own when the programme is off; Settings > Secções > Dress code)
   and the seat map in the guest's table modal (`showSeatMap`, `SeatMap.tsx`:
   `Table.capacity` chairs, the guest's `count` highlighted, the others only
   as a count from `GET /api/tables`' `seated`, never names), and on a birthday
   with the regal cover or layout, the arch round the photo all in gold, without
   the template's second colour (`regalGoldFrame`, "Arco só em dourado" in
   Settings > Modelo e estilo, `regalFrameGradient()` in `RegalPortrait.tsx`). A template's
   `starter` may turn some on for new invitations; never change what
   an existing invitation shows by default.
