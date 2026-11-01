# Plan: one shared multi-tenant app on `*.vitana.rsvp`, self-service

> [!IMPORTANT]
> **Future requirement — do not implement yet.** The app stays as it is
> (single-tenant, one container per instance) until after the couple's own
> wedding (26, 28 and 29 November 2026). Don't start any phase below, and
> don't change existing code "in preparation" for it, before then. Revisit
> once the wedding is over.

Status: **future requirement, nothing implemented.** It would replace Phases 2–5 of
`docs/PLAN-per-customer-deployments.md` (one container per couple) as the
route to a self-service SaaS. Phase 1 of that plan (host-agnostic app,
runtime config) is done and is reused here.

## Target topology

```
vitana.rsvp                 → landing, /demos, /templates, /terms,
                              /signup, /account, /i/<sub>/… (WhatsApp redirect)
<couple>.vitana.rsvp        → that couple's dashboard, login and guest invitations
        ↘ all of them: one app (one image, one container), one PostgreSQL database
```

Guest links don't change shape: `https://ana-joao.vitana.rsvp/sabado/rui-silva-xkqpmzta`.

## Why one shared app instead of a container per couple

With self-service signup and one shared WhatsApp number (decided), separate
containers would need a control-plane database, a provisioning worker that
drives the Coolify API, a WhatsApp webhook router that forwards events to N
containers, and N databases to migrate, back up and monitor. The shared app
needs none of that:

| | Container per couple | One shared app |
|---|---|---|
| New couple | Create DB + role, secrets, Coolify resource, deploy, cron, monitor | Insert one `User` row |
| Time to live | Minutes, can fail halfway | Instant, one transaction |
| WhatsApp webhook | Router + forwarding + `biz_opaque_callback_data` | The existing `/api/whatsapp/webhook` |
| Releases / schema changes | N times | Once |
| Cron, monitors, backups | N of each | 1 of each |
| Memory | ~150–250 MB per couple | Grows with traffic, not couples |
| Offboarding | Dump, stop, drop DB, remove cron/monitor, delete S3 prefix | Delete the `User` (cascade) + their R2 folder |

What we give up: isolation by construction (a query missing its owner
filter can leak across couples), per-couple release timing (every release
reaches every couple at once), and blast radius (one outage takes everyone
down). The plan below is mostly about closing the first one.

The change is smaller than it sounds because the app was multi-tenant once
and the ownership checks survived: every `Invitation` has a `userId`; owner
API routes compare `invitation.userId === session.user.id`, most through
`requireSession()`/`requireOwnedEntity()`/`checkOwnership()` in
`src/lib/apiAuth.ts`; guests, tables, groups, messages, sent messages and
queued replies hang off an invitation with `onDelete: Cascade`; uploads
already go under `users/{userId}/` (`buildUploadKey()`).

## Tenant model

**Tenant = `User`.** One account per couple, no separate `Account`/`Tenant`
table and no `tenantId` column on every model: data is already partitioned
by `Invitation.userId`.

```prisma
model User {
  // …existing fields…
  subdomain  String  @unique   // "ana-joao" → ana-joao.vitana.rsvp
  plan       String  @default("basic")
  status     String  @default("pending") // pending (unpaid) | active | archived
}
```

---

## Product scope

What the SaaS keeps, changes, leaves out and adds, compared with today's
single-couple app. Nothing in `src` is specific to one couple, so nothing has
to be removed just because the app becomes shared.

### Keep as is (the core couples pay for)

| Feature | Why it fits |
|---|---|
| Several invitations per account (e.g. Sábado/Domingo) | Common in the market, rare in competitors; plans can cap the count |
| Invitation designs (`src/lib/templates.ts`), demos and optional extras (wax seal, flowers, calendar, timeline, verse, couple's note) | The "try before you buy" gallery; extras can be a premium tier. These are the page's look, not the WhatsApp message templates (see below) |
| Personal guest links with the random code | Selling point and protection |
| Guest list, groups, Excel import/export | Self-service couples arrive with spreadsheets |
| RSVP form, companion names, "Quantos vêm?" | Core value; already off by default per invitation |
| Image invite and confirmation card (PNG/PDF) | Lets couples who don't want WhatsApp share or print; fits a cheaper plan |
| Tables and seat map | Strong differentiator |
| Programme with map links, guestbook, registry, photos | Standard expectations |
| Preview link | Even more useful when the other partner has no login |
| Opened count / last opened | Couples like seeing who opened |
| Messages tab, WhatsApp templates, button taps, delivery failures, RSVP reply queue | The main reason to pay; moves to the shared number (Phase 6) |
| Automatic reminder, table reveal, thank-you | "Set and forget" automation |
| Phone + password login, lockout, sessions | Phone fits the market |

### Change

| Today | Problem | SaaS version |
|---|---|---|
| `ensureOwnerCreated()` from env | Nobody edits env for a customer | Signup on the apex (Phase 4) |
| Install-time onboarding | Install = platform now | Once per couple, after signup/payment |
| Demo CTA "Quero este modelo" (WhatsApp/email lead) | A sales lead, not self-service | "Começar com este modelo" → signup with that demo pre-selected |
| Unlimited WhatsApp sends | Vitana pays Meta per message; the daily limit is shared | Allowance per plan, shown in the dashboard, with top-ups |
| Unlimited invitations and photos | Storage and messages cost money | Plan limits: invitations, guests, photos/MB |
| WhatsApp/SMTP/PostHog/storage configured per couple | Couples can't set up Meta or SMTP | Platform-wide: one WhatsApp number, one SMTP sender, one PostHog project, one Cloudflare R2 bucket (Phase 5); own WhatsApp number only as a premium add-on |
| Password reset by email, email optional | A couple without email can't recover the account | Email required at signup; later, reset via a WhatsApp authentication template on the shared number |
| Template wording as if sent by the couple | Sender is "Vitana" | Re-word to name the couple (Phase 6) |
| Bare `<couple>.vitana.rsvp/` page | Fine | Keep; optionally add a "Criar o meu convite" referral link |
| Editable event slug | Unique across the whole database | Unique per couple (Phase 1) |
| WhatsApp health probe per instance | One shared number | One probe for the platform |

### Leave out

- Per-couple deployment machinery (`INSTANCE_MODE` per couple, per-couple
  `S3_KEY_PREFIX`/`CRON_SECRET`): kept only for dev and the migration period.
- Couples changing WhatsApp message templates in any way (see "WhatsApp
  message templates are fixed" below).
- SMS, `wa.me` deep links, the Evolution API: stay removed.
- Any staff view of couples' data at launch: only later, read-only with an
  audit log (Q7).
- Custom domains and couples' own WhatsApp numbers at launch: later paid
  add-ons (Q4, Phase 6 §7).

### WhatsApp message templates are fixed

The WhatsApp messages are the templates Meta approved under Vitana's
account (`src/lib/whatsapp-templates.ts`), so in self-service couples can't
change them:

- **No editing** of a template's text, buttons, header or language, in the
  dashboard or anywhere else. The app has no editable message texts today
  (AGENTS.md §3); the SaaS keeps it that way.
- **No per-couple templates** and no couple-submitted templates: one set,
  approved once, used by every couple. Which template goes to a guest is
  chosen by the app from the guest's state (`chooseGuestTemplate()`), not by
  the couple.
- **Only the variables come from the couple's data:** names, date, venue,
  programme lines, table, links. They go through `cleanParam()` as today.
  Because those fields end up in Meta messages, the dashboard should show
  where they're used (the existing single-send preview, `GET
  /api/guests/[id]/whatsapp-preview`) and keep enforcing the length/format
  rules Meta applies to variables.
- **Template changes are Vitana's job:** wording, new templates or a new
  language are edited in code, submitted to Meta, and released once
  approved, for every couple at once. Keep the template definitions in one
  place in code so what's submitted to Meta and what the app sends never
  drift.
- **A couple's own WhatsApp number** (later add-on, Phase 6 §7) uses the
  same fixed set, submitted by Vitana under that number's account; still no
  couple editing.
- What couples *do* choose stays outside Meta: the invitation design,
  extras, and settings such as automatic replies on/off and the
  reminder/table-reveal/thank-you automations.

### What couples can't change

Besides the WhatsApp message templates, these are locked or limited in
self-service. Every limit is enforced on the server, not only hidden in the
dashboard.

**1. Things that break links already sent**

| What | Today | SaaS rule |
|---|---|---|
| Subdomain | Set per instance | Locked once the first invitation goes out; renames only through support, with the old name redirecting (Q8) |
| Event slug (Settings > Avançado) | Freely editable, even after links are out | Locked once any guest has opened their link or been sent a message, or keep old slugs as redirects |
| Guest link | Never regenerated | Keep: no "change guest link" once sent |

**2. Things that could turn the shared number into a spam or scam tool**

With one shared number, anyone who signs up sends as "Vitana", and every
block or report lowers the number's quality rating for every couple.

| What | Risk | Rule |
|---|---|---|
| Programme map links | Go into the WhatsApp message; today any URL is accepted, so a fake "couple" could send phishing links from Vitana's number | Accept only Google Maps, Apple Maps and OpenStreetMap links, `https` only, checked by host: Google (`maps.google.com`, `www.google.<tld>/maps`, `maps.app.goo.gl`, `goo.gl/maps`), Apple (`maps.apple.com`), OpenStreetMap (`www.openstreetmap.org`, `osm.org`). Anything else (Waze and other services included) is refused when saved, with a message naming the accepted services; links already saved that don't match fall back to a Google Maps search for the place (`mapLink()`) |
| Guest phone numbers | Bulk-loading strangers' numbers; messages to costly or high-fraud destinations | Valid international numbers only (Phase 6b); a platform-managed country blocklist for premium-rate/high-fraud destinations; guests per plan and new guests per day capped |
| How often a guest is messaged | Repeated reminders lead to blocks | One invitation per guest, at most N reminders, a minimum gap between sends to the same guest |
| Sending hours | Night-time messages lead to reports | Sends and automations only in daytime (e.g. 08:00–20:00 Maputo time), not configurable; outside it, queued |
| "Vitana" naming and the opt-out in messages | Removing them hides who is sending | Always on |
| Declined and opted-out guests | Messaging them anyway | Already refused for declined guests; extend to opted-out guests; no override |
| Text in names, title and other variables | Ads or links hidden in fields that end up in messages | Length limits and no URLs in those fields, on top of `cleanParam()` |
| Registry payment details (M-Pesa, bank) | A fake wedding asking guests for money | Allowed, plus a "Denunciar" link on the invitation and a way for Vitana to suspend an account |

**3. Things that affect billing and plans**

| What | Rule |
|---|---|
| Wedding date | Drives end-of-event and retention, so it can only move within a window (e.g. 18 months from purchase); stops a cheap plan being stretched indefinitely |
| Invitations, guests, photos, WhatsApp messages | Plan limits |
| "Vitana" mark on free-plan pages | Removable only by upgrading |
| Premium extras (seal, flowers, timeline…) | Locked to the plan; shown as previews on cheaper plans |

**4. Platform-only**

| What | Why |
|---|---|
| WhatsApp, SMTP, PostHog, R2 settings | Shared platform credentials; never shown to couples |
| Automation timing (reminder, table reveal, thank-you) | Couples turn them on or off; the schedule is the platform's (respects sending hours and limits) |
| Base invitation designs | Couples pick a design and use the existing per-invitation overrides; no custom CSS/HTML/scripts (security, and the phone-width guarantee) |
| Search indexing | Couple pages are never indexed; no setting |
| Login phone number | The account's identity; changing it requires confirming the new number or the email |
| Uploads | Images only, size limits, photo location data stripped |

**Still fully the couple's:** the invitation's content and design, guests
and groups, tables, programme, photos, RSVP deadline and options (companion
names, "Quantos vêm?"), automatic replies on/off, the automations on/off,
guestbook moderation, and the second partner's access.

The map-link restriction would also help today's single-couple app; like the
rest of this plan, only after the wedding.

### Add

1. **Second partner login.** Both partners will want access: a second user
   on the same account, or an invite link.
2. **Wedding planner account.** One login managing several couples; a
   possible B2B market and a reason to keep tenant = account, not tenant =
   wedding.
3. **Account page:** plan, usage (messages, guests, storage), payment
   history, receipts.
4. **Payments** (Phase 7): M-Pesa/e-Mola and international cards, plans,
   renewals, add-ons.
5. **End of life:** "this event has ended" page after the wedding, export
   (guest Excel + photo zip), automatic deletion after the retention period.
6. **Terms and privacy** for couples and guests: the couple confirms their
   guests expect the messages; guests get an opt-out (Phase 6 §1).
7. **In-dashboard help**, since no one is there to explain things.
8. **Platform analytics for Vitana:** signups, conversion, active weddings,
   messages per couple, from the one database.

### Plan tiers (example, prices TBD — Q6)

- **Grátis:** one invitation, demo designs, image invite and card, RSVP by
  link, a "Vitana" mark on the page.
- **Essencial:** two to three invitations, full guest tools, tables, a
  WhatsApp allowance for about 150 guests.
- **Premium:** more invitations and messages, the extras (seal, flowers,
  timeline), second partner login, longer retention.
- **Add-ons:** custom domain, own WhatsApp number, extra messages.

---

## Phase 0: Prerequisites (before customer #1)

1. **`prisma db push` → `prisma migrate deploy`.** `start.sh` runs
   `db push --accept-data-loss`; on a shared database a rename silently
   drops every couple's data. Generate a PostgreSQL baseline into
   `prisma/migrations`, point the runtime `prisma.config.js` in the
   Dockerfile at it, and from then on ship committed migrations.
2. **Meta business verification** for Vitana's business portfolio, so the
   shared number's daily messaging limit can grow (see Phase 6).
3. **Consent question settled with Meta** (support or a Meta partner): can
   Vitana, as sender, message guests whose numbers the couple collected,
   given signup terms and template wording that name the couple? This is the
   biggest policy risk of the shared number.

## Phase 1: Data model

1. `User.subdomain @unique`, `User.plan`, `User.status` (above).
2. `Invitation.slug @unique` → `@@unique([userId, slug])`. Today two couples
   couldn't both have "sabado". Update `src/lib/generateEventSlug.ts` and the
   collision check in `src/app/api/invitations/[id]/route.ts:73` to look
   within the owner's invitations only. `Guest` is already
   `@@unique([invitationId, slug])`.
3. Phone numbers: `User.phone @unique` and `OtpVerification.phone @unique`.
   Decide (open question Q1) whether one phone = one account across the
   platform (keep global unique; simplest), or unique per subdomain
   (`@@unique([subdomain, phone])` and OTP keyed the same way). All phone
   columns move to international E.164 digits (Phase 6b).
4. `PlatformConfig` stays global (boot-migration markers only).
5. Optional, later: `SubdomainAlias` (old → current, for renames) and
   `Domain` (custom domain → user, Q4).

## Phase 2: Host → tenant resolution

1. `src/lib/tenant.ts`: `getTenantFromHost(host)` → the apex (`null`, the
   brand site) or `{ userId, subdomain }`, looked up by `User.subdomain`,
   cached briefly in memory. Unknown subdomain → 404 (or redirect to the
   apex, Q2). Reserved names are never tenants: `www`, `app`, `api`,
   `admin`, `mail`, `status`, `demo`, `ingest`.
2. `src/proxy.ts` replaces the `INSTANCE_MODE` switch with "apex or
   subdomain": the apex serves today's marketing route list plus `/signup`,
   `/account`, `/i/*`; a subdomain serves today's couple routes. Path lists
   stay in `src/lib/instance-routes.ts`. Pass the resolved subdomain to
   server code as a request header (set by the proxy, stripped from the
   incoming request) or re-resolve from `headers()`.
3. `INSTANCE_MODE` stays as an override for local dev and for running a
   single-couple instance (`luyben` during migration); `marketing`/`couple`
   keep meaning what they mean today.
4. `getSiteUrl()` (`src/lib/site-url.ts`, 14 callers) becomes "this
   tenant's URL": from the request on the web, from `user.subdomain` in
   cron and other non-request code (`tenantUrl(user)`). `VITANA_URL` stays
   the brand link.
5. `/robots.txt`, `/sitemap.xml`: apex as today's marketing mode; subdomains
   disallow everything, as today's couple mode.

## Phase 3: Scope every public lookup by tenant (the leak surface)

Owner routes are already scoped by the session's `userId` (Phase 4 ties the
session to the subdomain). Public, guest-facing code is where a lookup by
name crosses couples. Every one of these filters by the request's tenant:

| Where | Today | Change |
|---|---|---|
| `src/app/[eventSlug]/[guestSlug]/page.tsx:32` | `invitation.findUnique({ slug })` across everyone | `findUnique({ userId_slug: { userId: tenant.userId, slug } })` |
| Preview links (`preview-{previewCode}`, same page) | invitation by slug | as above, then `previewCode` |
| `GET`/`PUT /api/guests/[id]` (guest view, RSVP) | guest by id | also require `guest.invitation.userId === tenant.userId` |
| `POST /api/guests/[id]/opened` | guest by id | same |
| `GET`/`POST /api/messages` (guestbook) | by invitation id | same |
| `GET /api/tables` (`seated` for the seat map) | by invitation id | same |
| `src/app/og/cover/[id]` | invitation by id | same |
| `GET /api/invitations/[id]` (public read) | by id | same |
| `/dashboard/new/from-demo/[slug]` | demo constant | unchanged (creates under the session user) |

IDs are cuids and not guessable, so the id-based rows are defence in
depth; the slug-based rows are real cross-tenant bugs if missed. Put the
check in one helper (`requireTenantInvitation(invitationId)`) rather than
repeating it.

**Optional safety net, after the explicit filters:** PostgreSQL row-level
security keyed on `app.current_user_id` set per request (a Prisma client
extension running each query in a transaction that sets it). A forgotten
filter then returns nothing instead of another couple's guests. Costs a
transaction per request; evaluate once the app is live.

## Phase 4: Auth, signup, onboarding

1. **Session bound to the subdomain.** Cookies are already host-only
   (`src/lib/auth.ts` sets no `domain`). Additionally, `getSession()`
   (`src/lib/session.ts`) rejects a session whose `user.subdomain` isn't the
   request's tenant. One shared `JWT_SECRET`.
2. **Login and password reset** (`/api/auth/login`, `/api/auth/reset-password/*`)
   look the phone up within the tenant (or globally, per Q1) and only log
   into the subdomain's own user. Lockout (`src/lib/login-lockout.ts`) is
   per user and unchanged.
3. **Signup on the apex** (`/signup`), replacing `ensureOwnerCreated()` as
   the way accounts appear:
   - name, phone, email, password, subdomain, optional chosen demo;
   - subdomain check: `^[a-z0-9](?:[a-z0-9-]{1,30}[a-z0-9])$`, not reserved,
     not taken (live availability check);
   - creates `User` with `status: "pending"`, then payment (Phase 7); on
     payment `status: "active"`, clone the chosen demo with the existing
     from-demo logic, redirect to `https://<sub>.vitana.rsvp/login`
     (or straight in with a one-time login token).
   - `ensureOwnerCreated()` stays for dev and single-instance installs only.
4. **Onboarding:** `src/app/onboarding/page.tsx`'s "redirect once any
   invitation exists" becomes "once *this user* has one".
5. **Account page on the apex** (`/account`): plan, renew, export, delete,
   "open my site". Logs in against the user's subdomain session or its own
   apex session (Q3).
6. **`status` gating:** `pending` sees only the payment step; `archived`
   (after the wedding + retention period) keeps guest links showing a
   "this event has ended" page, no dashboard.

## Phase 5: Per-tenant URLs, cron, other integrations

1. **Cron** (`/api/cron/{rsvp-reminder,table-reveal,thank-you,rsvp-replies}`)
   already loop over all invitations; switch their link building to
   `tenantUrl(invitation.user)`. One `CRON_SECRET`, four scheduled tasks.
2. **Email:** one Vitana SMTP sender for password resets (`src/lib/email.ts`
   unchanged). The reset email links to the user's subdomain.
3. **Analytics: PostHog (decided), one platform project** shared by the
   apex and every subdomain, through the existing runtime config
   (`POSTHOG_KEY`/`POSTHOG_HOST`, `src/lib/posthog-config.ts`) and the
   `/ingest` proxy route. No per-couple projects.
   - Every event carries `tenant: <subdomain>` and `plan`, and is tied to
     a PostHog group of type `couple` keyed by subdomain, so funnels and
     usage can be read per couple and per plan. (Group analytics is a paid
     PostHog add-on; the plain `tenant` property works without it.)
   - Owners stay identified by `User.id` (`src/lib/users.ts`), as couples
     are Vitana's customers. Guests stay anonymous (`person_profiles:
     "identified_only"`, as today): never identify a guest, and never put
     a guest's name, phone or RSVP text in event properties.
   - Session replay keeps `maskAllInputs` and the network redaction; on
     guest-facing pages, record only a sample (or turn replay off there)
     to keep volume and privacy in check.
   - Signup funnel on the apex: landing → demo → signup → payment →
     first invitation → first send. Marketing-site visitors and later
     owners are linked when the owner signs up (`identify` on signup).
   - **Feature flags** from PostHog for gradual rollouts per couple or per
     plan (Phase 10).
   - Pick PostHog's EU or US cloud region once (it can't be moved later)
     and list it in the privacy policy (Phase 6b §8). Events from EU guests
     may need a consent banner; decide with the legal check (Q9).
   - Couples' own numbers in the dashboard (opened, confirmed, sent) keep
     coming from the database, not PostHog.
4. **Storage: Cloudflare R2 (decided), one bucket** for every couple,
   through the existing S3-compatible client (`src/lib/storage.ts`,
   `@aws-sdk/client-s3`, `S3_ENDPOINT` set to the R2 account endpoint). No
   code change is needed to use R2 itself.
   - Keys stay `users/{userId}/…` (`buildUploadKey()`), with the small
     copies next to the originals (`src/lib/photo-variants.ts`).
     `S3_KEY_PREFIX` stays global (e.g. empty, or `prod/` to share the
     bucket with staging).
   - Public reads through a custom domain on the bucket (e.g.
     `media.vitana.rsvp`, `S3_PUBLIC_URL`), so Cloudflare's cache serves
     photos; R2 charges no egress, which matters for photo-heavy invitation
     pages.
   - One R2 API token scoped to this bucket only (object read/write), held
     only by the app.
   - **Storage per couple** for plan limits: R2 can't sum a prefix cheaply,
     so record each upload's size in the database (a `StoredFile` row or a
     running `User.storageBytes`) at upload and on delete, and check the
     plan's limit before accepting an upload.
   - Offboarding deletes every object under `users/{userId}/` (list +
     batch delete), after the couple's export.
   - Data location: set the bucket's location hint or jurisdiction once at
     creation and list it in the privacy policy (Phase 6b §8).
   - Staging and e2e use a separate bucket (or the existing blank-S3 e2e
     setup), never the production one.
5. **Boot steps** in `src/lib/db.ts` (`migration.guestLinkCodes`, small
   photo copies, slug backfills) already iterate all rows; keep them global.

## Phase 6: WhatsApp (one shared Vitana number)

Decided: one Vitana WhatsApp Business number on the Cloud API, templates
approved once, no Tech Provider / Embedded Signup.

Unchanged: `sendWhatsAppTemplate()`/`sendWhatsAppText()` with one set of
`META_WHATSAPP_*` env vars; `/api/whatsapp/webhook` with Meta's signature
check (every couple's events arrive at the one app); button taps
(`guestId:ANSWER`; guest ids are globally unique, so the guest finds the
invitation and its owner) and the own-number check; delivery failures by
`messageId`; the RSVP reply queue and its cron; header images; template
choice per guest; `/api/health/whatsapp`.

Changes:

1. **Templates re-approved under Vitana's account.**
   - "Ver convite" button URL: `https://vitana.rsvp/i/{{1}}`. Meta lets only
     the end of a button URL vary, so it can't point at each couple's
     subdomain.
   - Wording names the couple and Vitana ("Ana & João pediram à Vitana
     para lhe enviar…"), since the sender shown is "Vitana".
   - Keep every template strictly about the event so it stays in the
     **utility** category; marketing templates cost more and fall under a
     per-person daily cap across all businesses.
   - Optional "Não quero receber mensagens" quick reply, which marks the
     guest opted out (new `Guest.whatsappOptOut`), checked before every send.
2. **`inviteUrlSuffix()`** (`src/lib/whatsapp-templates.ts:115`) prefixes
   the owner's subdomain: `ana-joao/sabado/rui-xxxx`.
3. **`/i/[sub]/[...path]`** on the apex: redirects to
   `https://<sub>.vitana.rsvp/<path>`, only for subdomains that exist (no
   open redirect).
4. **Fair share of the daily limit.** Meta's messaging limit counts unique
   people a business starts conversations with per rolling 24 h, for the
   whole business portfolio; replies inside the 24-hour window don't count.
   So:
   - a daily per-couple allowance (count of business-initiated
     `SentMessage` rows by owner over 24 h), configurable per plan;
   - when Meta refuses for a limit reason, queue the send for later
     instead of marking it failed.
5. **Usage per couple** for pricing: `SentMessage` grouped by
   `invitation.userId`, shown on `/account`.
6. **Guests' free-text messages** now reach Vitana's number. Decide (Q5):
   ignore as today, or an automatic "este número não lê mensagens; fale com
   os noivos" reply.
7. **Later, optional paid extra: the couple's own number.** A
   `WhatsAppAccount` table (number id + encrypted token) per user;
   `getWhatsAppConfig(userId)` uses it, else the shared config; the webhook
   tells them apart by `entry[].changes[].value.metadata.phone_number_id`.
   Numbers added by hand (no Embedded Signup).

Meta's limit tiers, upgrade rules and category rules change often; check
them against Meta's current docs before relying on any number.

## Phase 6b: SADC couples, international guests

**Launch scope:** subscriptions and logins (couples) are open **only to SADC
countries** at first; **guests can be anywhere**. Opening subscriptions
beyond SADC is a later decision (Q9).

SADC members, as of writing (check the current list when implementing):
Angola, Botswana, Comoros, DR Congo, Eswatini, Lesotho, Madagascar, Malawi,
Mauritius, Mozambique, Namibia, Seychelles, South Africa, Tanzania, Zambia,
Zimbabwe. Keep the list in one constant (`SUBSCRIPTION_COUNTRIES` in
`src/lib/countries.ts`) so widening it later is a one-line change.

Today the app assumes Mozambique in a few places; each becomes a setting or
a per-record value. Mozambique stays the default.

**0. Enforcing the SADC scope.**
- Signup: the couple picks their country from the SADC list only; their
  login phone must be a number from a SADC country; the payment's country
  (billing country / mobile-money country) must match the list too.
- Login: the phone country picker shows SADC dialling codes only.
- Guests: any valid international number (minus the platform blocklist,
  "What couples can't change" §2).
- An account's country is set at signup and not editable by the couple
  (support only), since it drives prices, taxes and payment methods.

**1. Phone numbers (the biggest change).**
- Today `src/lib/phone.ts` accepts only Mozambican mobiles
  (`validateMozambicanPhone()`: 9 digits, prefixes 82–87), stores them as 9
  local digits, and `formatPhoneNumber()` adds `258` when sending. It's used
  by login, password reset, OTP, guest create/update, bulk import, WhatsApp
  sending and the button-tap own-number check.
- Replace it with one international validator (`validatePhone(input,
  defaultCountry)`), backed by `libphonenumber-js` (its small metadata
  build, so it stays usable in the client-side bulk import). Input without
  a country code uses a default country: the couple's account country for
  guests, the country picked in the login/signup form for owners (SADC
  only, §0).
- Store every phone as E.164 digits (`258842217064`, `351912345678`).
  One-time migration: existing 9-digit Mozambican numbers get `258`
  prefixed (a boot step like `migration.guestLinkCodes` in
  `src/lib/db.ts`, or a Prisma migration).
- `formatPhoneNumber()` becomes a no-op on stored numbers; the webhook's
  own-number check (`src/lib/whatsapp-rsvp-buttons.ts`) compares E.164 with
  Meta's `from`, which is already international.
- Forms: a country selector with flag and dialling code, defaulting to
  Mozambique; the guest Excel accepts numbers with or without `+code`.
- Error messages no longer name Mozambican networks.

**2. Login and signup.**
- Phone + password stays, with any SADC number (§0).
- Email becomes required at signup (password reset is by email, and many
  international users expect it). Optional later: login by email + password
  as an alternative to phone.
- Lockout, sessions and OTP don't depend on the country.

**3. Time zones.**
- SADC alone spans UTC+1 (Angola, western DR Congo) to UTC+4 (Mauritius,
  Seychelles), so a fixed zone doesn't work even at launch.
- `EVENT_TIME_ZONE = "Africa/Maputo"` (`src/lib/rsvp-deadline.ts`) becomes
  `Invitation.timeZone` (IANA name, default `Africa/Maputo`, chosen at
  creation from the couple's country, editable in Settings). Used for the
  RSVP deadline, programme times, the calendar entry (ICS) and the cron
  jobs' "N days before".
- The sending-hours rule (08:00–20:00) applies in the *guest's* time zone,
  guessed from their number's country (the invitation's zone when the
  country has several).

**4. Language and formats.**
- The app, invitations and messages are Portuguese only (`lang="pt-MZ"`,
  `pt-PT`/`pt-MZ` date formatting, WhatsApp templates in `pt_PT`).
- SADC is mostly English-speaking (South Africa, Zimbabwe, Zambia,
  Botswana, Namibia, Malawi, Tanzania…), with Portuguese (Mozambique,
  Angola) and French (DR Congo, Madagascar, Comoros, parts of Mauritius and
  Seychelles). So **English is the second language and is needed to open
  SADC beyond Mozambique and Angola**; French comes later.
- Step 1 (with signup in Mozambique and Angola): Portuguese; dates
  formatted per the invitation's locale instead of hardcoded `pt-MZ`.
- Step 2 (before opening the English-speaking SADC countries): English.
  WhatsApp: the same template names submitted in
  `en` as well (Meta keeps one name with several languages); the language
  is chosen per guest (`Guest.language`, default the invitation's), so a
  Mozambican wedding can message foreign guests in English. The invitation
  page and RSVP form get a language switch; the dashboard follows the
  couple's language. Strings are hardcoded in JSX today, so this needs a
  translation layer, and that's the bulk of the work.

**5. WhatsApp cost by country.**
- Meta prices each message by the recipient's country, and some countries
  cost several times more than Mozambique. The per-plan allowance counts
  **cost units** (or credit) instead of message counts, priced per
  destination country, so a wedding with many guests abroad uses its
  allowance faster rather than costing Vitana more.
- The platform blocklist of premium-rate/high-fraud destination countries
  ("What couples can't change" §2) is managed by Vitana, not the couple.

**6. Guests without WhatsApp.**
- In some countries guests don't use WhatsApp. The image invite and the
  personal link already work without it; add **send the invitation link by
  email** from the guest drawer and the Messages tab (`Guest.email`
  optional, through the platform SMTP sender, with the same consent and
  opt-out rules). No SMS (AGENTS.md §3).

**7. Payments and pricing.**
- Mobile money is how most SADC couples pay, and it differs per country
  (e.g. M-Pesa/e-Mola in Mozambique; M-Pesa, Airtel Money, MTN MoMo,
  EcoCash and others elsewhere). Pick a payment aggregator that covers
  several SADC countries, plus cards (South Africa and Mauritius are
  card-heavy) (Phase 7).
- Prices in MZN for Mozambique and in one regional currency for the rest
  (USD or ZAR), chosen by the account's country.
- Taxes: some SADC countries tax digital services sold into them by foreign
  suppliers (South Africa, for one, requires VAT registration above a
  turnover threshold). Check with an accountant per country before opening
  it (Q9).

**8. Data protection.**
- Couples are in SADC, so the couples' side follows SADC countries'
  data-protection laws (e.g. South Africa's POPIA, and Mozambique's own
  rules): privacy policy and terms in each launch language, a data
  processing agreement for couples, a record of where data is stored.
- Guests can be anywhere, including the EU (GDPR): guests' right to access
  and delete their data (a "remove my data" link on the invitation) covers
  the main obligation. Confirm with a lawyer (Q9).

**9. Registry and money.**
- The registry's payment details are free text today, so any country's
  bank or wallet works. Gift amounts, if ever shown, use the invitation's
  currency (`Invitation.currency`, default MZN).

**Tests:** E.164 parsing for several countries and the 9-digit migration;
login and signup with SADC numbers (`+258`/`+27`/`+263`/`+244`) and refused
with a non-SADC one (`+351`); guest create with non-SADC numbers
(`+351`/`+44`/`+55`) accepted; the button-tap
own-number check with an international guest; RSVP deadline and cron in a
non-Maputo time zone; e2e: a guest with a foreign number on the 320px/375px
checks.

## Phase 7: Payments

Out of scope for detailed design here (Q6). Shape: `/signup` → checkout
(M-Pesa/e-Mola provider for Mozambique; an international card provider
for everyone else) → provider webhook on the apex marks the user `active`. Plans differ by WhatsApp allowance, number of
invitations, retention period, and later custom domain / own number.

## Phase 8: Infrastructure

1. **DNS:** `vitana.rsvp` and `*.vitana.rsvp` → the server (as already
   planned). No DNS change per couple.
2. **TLS: one wildcard certificate** `*.vitana.rsvp` + apex. Let's Encrypt
   issues wildcards only via DNS-01, so Traefik needs the DNS provider's API
   token (Cloudflare is straightforward), or Cloudflare in front serves the
   edge certificate with Full (strict) to the origin.
3. **Traefik router:** `HostRegexp` for `{sub:[a-z0-9-]+}.vitana.rsvp` plus
   the apex, all to the one container.
4. **One PostgreSQL** with Coolify's scheduled backups; one uptime monitor
   on `/api/health`, one on `/api/health/whatsapp`.
5. Scale later by running more replicas of the same container behind
   Traefik (the app keeps no in-process state that matters except
   `src/lib/rate-limit.ts`'s in-memory counters; move those to the
   database or Redis before adding a second replica).

## Phase 9: Migrating existing instances

`luyben` (and any couple instance created by then):

1. `pg_dump` the instance; import into the shared database under its
   `User`, set `subdomain = "luyben"`. Ids are cuids, no collisions.
   Write this as a script (`scripts/import-instance.ts`) that refuses on any
   slug conflict within the user.
2. S3 objects already live under `[prefix]users/{userId}/`; keep the old
   prefix readable (stored URLs are absolute) or copy and rewrite URLs.
3. Point `luyben.vitana.rsvp` at the shared app. Guest links, preview
   links and invitations already sent keep working: the subdomain resolves
   and slugs don't change. Old WhatsApp buttons pointing at
   `luyben.vitana.rsvp/...` keep working; old taps (`guestId:ANSWER`) too.
4. The current WhatsApp number either becomes the shared Vitana number or
   stays as luyben's own number (Phase 6 §7).
5. Don't migrate a couple within two weeks of their wedding.

## Phase 10: Operations

- **Releases** reach everyone at once: run e2e against a staging copy,
  ship risky features behind a per-user flag, deploy outside peak hours
  (weekend evenings are when guests open invitations).
- **Offboarding** (status `archived` → retention ends): export (guest list
  Excel + photos zip) to the couple, delete `users/{userId}/` in R2, delete
  the `User` (cascade).
- **Support access:** no admin role today. Decide (Q7) whether Vitana staff
  get a read-only support view; if so, a separate `StaffUser` with audit
  log, never a flag on couples' `User`.

## Tests

- Cross-tenant tests for every Phase 3 row: a request on `a.vitana.rsvp`
  for couple B's slug, guest id, invitation id or table must 404/401.
- Same-slug invitations ("sabado") in two tenants resolve to each owner's.
- Session from tenant A rejected on tenant B even with a copied cookie.
- Signup subdomain validation (charset, reserved, taken, race on taken).
- `inviteUrlSuffix()` includes the subdomain; `/i/` refuses unknown subdomains.
- e2e (`e2e/`): two owner accounts on `a.localhost`/`b.localhost`
  (Playwright can resolve `*.localhost`), plus the existing width checks.

## Docs to update when implemented

- `AGENTS.md` §1a (deployment model), §2 ("one owner", "no signup", the
  `ensureOwnerCreated()` paragraph), §3 (WhatsApp: shared number, URL
  suffix; `src/lib/phone.ts` no longer Mozambique-only), §4, and the
  "no `tenantId`" rule (still true in spirit: tenant = `User`, no extra
  column).
- `SPECIFICATION.md`, `.env.example`, compose files.
- Mark `docs/PLAN-per-customer-deployments.md` Phases 2–5 superseded.

## Open questions

- **Q1 – Phone uniqueness:** one phone = one account platform-wide, or per
  subdomain?
- **Q2 – Unknown subdomain:** 404, or redirect to `https://vitana.rsvp`?
- **Q3 – Account management:** on the apex with its own login, or inside
  each subdomain's dashboard?
- **Q4 – Custom domains** (`anaejoao.com`): later paid extra via a `Domain`
  table and on-demand certificates (Cloudflare for SaaS or Caddy on-demand
  TLS).
- **Q5 – Guests' free-text WhatsApp messages** to the shared number: ignore
  or auto-reply?
- **Q6 – Payments:** provider, plans, prices, refunds.
- **Q7 – Support access** for Vitana staff.
- **Q8 – Subdomain renames:** forbid after the first invitation is sent,
  or allow with `SubdomainAlias` redirects?
- **Q9 – SADC rollout:** which SADC countries open first (Mozambique, then
  Angola and South Africa?); per-country tax registration and
  data-protection duties; when, if ever, to open subscriptions beyond SADC.
- **Q10 – Languages:** English is the second language (SADC); when does
  French follow? Per-guest language for WhatsApp from day one, or only once
  the invitation page is translated?

## Suggested order of work

1. Phase 0 (`migrate deploy`, Meta verification, consent answer).
2. Phase 1 + 2 + 3 + cross-tenant tests: one PR. Ship with only `luyben`
   on it (Phase 9) as the canary, signup still off.
3. Phase 4 (signup, session ↔ subdomain), Phase 5.
4. Phase 6 (templates re-approved, `/i/` redirect, per-couple allowance).
5. Phase 6b steps 1–3 (international phones with the E.164 migration,
   email at signup, per-invitation time zone): before or with open signup,
   since they change stored data.
6. Phase 8 (wildcard cert, Traefik), then Phase 7 (payments) and open
   signup, Mozambique first (Portuguese, M-Pesa/e-Mola).
7. Phase 6b steps 4–8 (English, cost units per country, email invites,
   SADC payments, per-country legal/tax), then open the other SADC
   countries one at a time (Q9). Guests are international from the first
   release of step 1.
