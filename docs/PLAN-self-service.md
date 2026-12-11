# Plan: self-service Vitana.rsvp

Status: **proposal**, nothing built yet. Builds on
[`PLAN-per-customer-deployments.md`](./PLAN-per-customer-deployments.md)
(Phase 1 done; its Phases 2–5 are hand-run steps this plan automates).

## Goal

A couple finds `vitana.rsvp`, picks a template, creates an account, pays,
and is designing their invitation on `<couple>.vitana.rsvp` within a few
minutes, **without us doing anything by hand**. Sending by WhatsApp, the
reminders, the thank-you and the retirement after the wedding all happen
without us too. We keep an overview and a few buttons (suspend, refund,
upgrade), nothing more.

Today every step needs us: create a database, create a Coolify resource,
type ~20 env vars, register a Meta app and number, submit 7 templates, set up
four cron tasks and an uptime monitor, hand over a password, and later dump
and delete everything.

## Decision 1: keep one container per couple, add a control plane

Two ways to get there:

| | **A. Container per couple + control plane** (recommended) | B. Make the app multi-tenant |
|---|---|---|
| Couple app | Unchanged: single-tenant, no `tenantId` (AGENTS.md §1a) | Every query, cron, upload, setting and env-based channel has to become per-account |
| Isolation | One DB and one `JWT_SECRET` per couple; a bug can't leak another couple's guests | One bug in one `where` leaks every couple's guest list |
| Cost per couple | ~150–250 MB RAM while running | Close to zero |
| Time to a working instance | 1–2 min (container start) | Instant |
| Upgrades/migrations | Rolled out per instance (more to automate, but each wedding can be held back) | One deploy for everyone, including couples in their final week |
| Work | New small service + a few hooks in the app | Large rewrite of a working app, with a guest-data leak risk |

Weddings are time-boxed: an instance is busy for ~6–12 months and then
retires (or sleeps, below). So the number running at once stays in the tens
for a long time, and a 16 GB VPS holds ~50. **Go with A.** Revisit B only if we
see hundreds of weddings at the same time; that would be a separate project.

The new piece is a **control plane**, "Vitana Console": a small service that
owns everything that spans couples (accounts, orders, instances), drives
Coolify, and is the only thing holding the Coolify API token and our Meta
app secret.

```
vitana.rsvp            marketing instance (unchanged, no DB): landing, demos, templates
  └─ "Começar" ───────►  conta.vitana.rsvp   Vitana Console (own DB)
                           ├─ signup, payment, choose subdomain
                           ├─ Coolify API: create DB + app, set env, deploy, upgrade, stop
                           ├─ cron scheduler + health checks for every instance
                           ├─ WhatsApp webhook router (Decision 2)
                           └─ /admin: our own overview
<couple>.vitana.rsvp   couple instance (same image as today, INSTANCE_MODE=couple)
```

The Console lives in this repo as a second app (`console/`, its own
`package.json` and Prisma schema, its own image). It does **not** go into
the couple image: that image is public, and the Coolify token must never be
inside it. It also keeps the "no admin surface" rule for the couple app intact.

## Decision 2: WhatsApp

This is the one step a couple can't do alone today. Registering a Meta
business, verifying a number, getting 7 templates approved and pasting a
webhook takes days and some technical skill. Options:

1. **Shared Vitana number (recommended to start).** One WhatsApp Business
   number of ours, our templates approved once, Meta billed to us and
   priced into the package. Works the moment the couple pays. Guests see
   the message come from "Vitana.rsvp" with the couple's names in the text.
   This reverses Q3 of the per-customer plan ("nothing goes out under a
   Vitana sender"), so it needs your OK.
   Needs:
   - The template's "Ver convite" URL can't point at each couple's
     subdomain (the URL base is fixed per template). It becomes
     `https://vitana.rsvp/go/<couple>/<event>/<guest>`, a static redirect on
     the marketing instance (no DB).
   - Button payloads gain the instance's name, so the Console's webhook can
     forward each tap and delivery status to the right instance (signed with a
     per-instance secret). The couple app's webhook handler stays the same.
   - Free-text replies from guests land in our inbox, not the couple's. The
     invitation and reminder say so ("responda pelos botões ou pelo link").
   - One daily sending limit is shared by everyone: start the number on
     the highest tier we can get, and the Console spreads bulk sends.
2. **Couple's own number via Meta Embedded Signup** (later, as an
   option). We register as a Meta *Tech Provider*. The couple clicks "Ligar
   o meu WhatsApp" and logs in to Facebook in a popup. The Console receives
   their WABA and number, creates our 7 templates in their account through the
   API (with their subdomain in the URL), and stores the token in their
   instance. Their webhooks still come to our one Meta app, so the same
   router applies. Needs Meta business verification and app review, and the
   couple pays Meta with their own card, which many couples in Mozambique
   won't have.
3. **No WhatsApp**: the app already works without it (manual sending, the
   export). This stays the fallback in either case.

## Decision 3: payment: Zenofy (decided)

We have no M-Pesa or e-Mola account, so payments go through
[Zenofy](https://zenofy.io/pt), a hosted checkout that takes M-Pesa and
e-Mola (and cards through Stripe) and pays the balance out to us. We never
handle the couple's money or card details ourselves.

**Cost:** Zenofy keeps **15% of each sale**; withdrawals are free
(zenofy.io/pt FAQ). For example, at 5 000 MZN a wedding we'd receive 4 250 MZN. No monthly
plan fee was found; to confirm when signing up.

**How it works:**
1. We create one Zenofy product per package (e.g. "Vitana – casamento").
   New products may need Zenofy's approval before their checkout goes live.
2. When a couple clicks "Pagar" in the Console, the Console creates a Zenofy
   order for that product through Zenofy's API, keeps the order id against
   the couple, and sends them to its checkout (`?lang=pt&currency=MZN`).
3. Zenofy POSTs a webhook when the order is **paid**, **refunded** or
   **cancelled**. The Console doesn't trust the webhook body alone: it reads
   the order's state back from Zenofy's order-status API (with our Api-Key)
   and only then pushes `paid` (or, on a refund, `suspended`) to the couple's
   instance.
4. Zenofy says webhook delivery is best-effort, so the Console also checks
   every unpaid order with a recent checkout against the status API every few
   minutes, and `/admin` has "verificar pagamento" for a stuck one.

All Zenofy code sits behind one small interface in the Console (create an
order, read its state, handle the webhook), so a second provider can be added
later without touching the rest.

**To confirm with Zenofy before building:**
- What the 15% includes: is it their fee, a tax they withhold, or both? Do
  M-Pesa/e-Mola cost extra?
- Where withdrawals go (bank account, M-Pesa wallet), how often, and whether
  an individual can sell or a company with a NUIT is needed. Invoices
  (faturas) for couples who need one.
- Whether order webhooks are signed (the SaaS-subscription ones send
  `X-Webhook-Secret`), and the exact payload: order id, status, buyer
  phone/email.
- A test mode, to try the whole flow without real money.

Until Zenofy is set up, the first couples can be free (beta), or pay by bank
transfer that we confirm with one click in `/admin`.

**What's free and what's paid** (proposal): creating an instance and
designing is free. Publishing and sending to guests need payment. One price
per wedding, valid until 3 months after the last invitation's date. Unpaid
drafts are deleted after 30 days of inactivity.

## What changes in the couple app (this image)

Small, and each change still works without the Console:

1. **Entitlement.** A new `POST /api/platform/entitlement` (bearer
   `PLATFORM_SECRET`, a new optional env) where the Console pushes
   `{ status: draft|paid|suspended|archived, paidUntil }`, stored in
   `PlatformConfig`. Publishing and sending check it. **No
   `PLATFORM_SECRET` means "paid forever"**, so `luyben` and any hand-made
   instance behave exactly as today.
2. **No plaintext password in env.** `ensureOwnerCreated()` also accepts
   `OWNER_PASSWORD_HASH` (bcrypt). The couple picks their password on the
   Console, which only ever passes the hash. They land on `/login` already
   knowing it.
3. **Initial template.** `INITIAL_DEMO=<slug>` (already suggested in the
   per-customer plan, Phase 4 §3b): the first invitation is created from the
   demo they picked on `vitana.rsvp`, so the first login skips the empty wizard.
4. **WhatsApp through the router** (with option 1): `WHATSAPP_ROUTER_URL`
   and `WHATSAPP_ROUTER_SECRET`. With them set, `sendWhatsAppTemplate()`
   sends through the Console instead of Meta directly, and the webhook
   accepts calls signed by the Console. Without them, nothing changes.
5. **Archived mode.** Once the wedding is over (`status: archived`): the
   invitations stay readable as a keepsake, the RSVP and mural close, sending
   stops, and the dashboard is read-only. It offers **"Descarregar tudo"**: a
   zip with the photos, mural messages, guest list (the existing Excel export)
   and each invitation as a PDF. Worth building first, for our own wedding.
6. **Billing banner and "Plano" page** in the dashboard: status, what's
   left to pay, a link to the Console. No prices or payments in the couple app.

## The Console

**For couples** (`conta.vitana.rsvp`, Portuguese, phone + password like the app):
- Sign up: names, phone, email, password, subdomain (checked live:
  `[a-z0-9-]`, not reserved, not taken), template (pre-filled from "Usar
  este modelo" on the brand site).
- "A preparar o seu convite…" while it's created (1–2 min), then a button
  to their `/login`.
- Payment (Zenofy checkout), and their order and receipt.
- Later: "Ligar o meu WhatsApp" (option 2), custom domain (Q4 of the
  per-customer plan).

**Provisioning**, a job with retries, each step idempotent (records what's done):
1. Create a Postgres database and role on the shared Postgres server.
2. Create the Coolify application from the pinned image tag, domain
   `https://<sub>.vitana.rsvp` (the wildcard DNS already points there), env:
   generated `JWT_SECRET`/`CRON_SECRET`/`PLATFORM_SECRET`, `S3_KEY_PREFIX=<sub>/`,
   the shared S3, SMTP and router settings, `OWNER_*`, `INITIAL_DEMO`.
3. Deploy, wait for `/api/health`, push the entitlement.
4. Email and WhatsApp the couple their link.

**For every instance, from one place** (replaces per-resource Coolify tasks
and Uptime Kuma monitors):
- The four cron calls (`rsvp-reminder`, `table-reveal`, `thank-you` daily,
  `rsvp-replies` every 10 min) and health checks, with an alert to us when one
  fails twice.
- **Upgrades:** pick an image tag, roll it out to `luyben` first, then the
  rest one at a time, stopping on the first failed health check. Instances
  whose wedding is in the next 7 days are skipped.
- **Lifecycle:** draft → paid → wedding passed → archived (3 months
  after) → retired (12 months after, with a warning email a month before:
  `pg_dump` to the bucket, delete the `S3_KEY_PREFIX/`, drop the DB, delete
  the resource).
- **RAM headroom:** archived instances keep running while the VPS has room.
  Once it's tight, the Console stops them and Traefik serves a static "este
  convite terminou" page in their place. Decide then; not needed for v1.

**For us** (`/admin`, only our login): instances, their status, wedding
date, payment (Zenofy order and state), last health check; re-check or
confirm a payment by hand, suspend, extend, retry
provisioning, open their Coolify resource.

**Shared services** this means we provide (decided per-couple today, Q3):
- **S3:** one bucket, prefix per couple. Already supported.
- **Email:** one SMTP account of ours (`no-reply@vitana.rsvp`) for password
  resets. Couples no longer bring a mail account.
- **PostHog:** one project of ours, each event tagged with the instance
  (`instance` property, from `APP_URL`). Couples don't need one. Their
  guests' data stays in their DB; analytics carry no guest names.

## Prerequisites (from the per-customer plan, still to do)

These come first. None of them is self-service work, but self-service on top of
them would be fragile:

1. **`prisma db push --accept-data-loss` → `prisma migrate deploy`** with a
   committed PostgreSQL baseline. With dozens of databases upgraded
   automatically, a renamed column must never silently drop data. **Blocker.**
2. Marketing instance on `vitana.rsvp` (Phase 2) and wildcard DNS/TLS
   (Phase 3).
3. Nightly `pg_dump` per database, and one test restore.
4. Privacy policy and terms that cover holding guests' names and phone
   numbers for couples (the brand site has `/terms` only).

## Order of work

| # | What | Size | Unblocks |
|---|---|---|---|
| 0 | Archived mode + "Descarregar tudo" in the couple app (our own wedding) | M | Keepsake for us; lifecycle later |
| 1 | `migrate deploy` + baseline; backups; marketing instance + DNS | M | Everything below |
| 2 | Couple-app hooks: entitlement, `OWNER_PASSWORD_HASH`, `INITIAL_DEMO`, plan banner | S | Console |
| 3 | Console v1: signup, provisioning via Coolify, Zenofy checkout + webhook, `/admin`, cron + health for all instances | L | **First self-service, paying couple** (without WhatsApp, or with us setting it up as today) |
| 4 | Shared WhatsApp number + router (option 1), `/go/` redirect | M | WhatsApp without our help |
| 5 | Upgrades and lifecycle automation (rollout, archive, retire) | M | Running dozens without hand work |
| 6 | Embedded Signup for own numbers (option 2), custom domains | L | Premium options |

Steps 0 and 1 are worth doing whatever we decide below. After step 3 we can
sell. Steps 4–5 make it truly hands-off.

## Open questions for you

1. **Architecture:** container per couple + Console (A, recommended) or
   multi-tenant (B)?
2. **WhatsApp:** OK to send from a shared Vitana number (reverses Q3), with
   own numbers later as an option?
3. **Price:** what does a wedding cost (Zenofy keeps 15%), and does it
   include WhatsApp messages (we'd pay Meta per conversation)?
4. **Free tier:** design free, pay to publish and send? How long do
   unpaid drafts live?
5. **Retention:** archive 3 months after the wedding, delete after 12?
6. **Hosting headroom:** stay on one VPS until ~50 live weddings, then add a
   second Coolify server?

## Risks

- **Meta:** a shared number's quality rating is shared too. One couple
  messaging people who don't know them lowers it for everyone. Mitigate:
  sends only to guests the couple added by hand or imported, per-instance
  daily caps, and the Console can pause an instance's sending.
- **Support load** moves from setup to "how do I…". The dashboard's own
  hints carry most of it, plus a WhatsApp support contact in the Console.
- **Two codebases in one repo:** CI must build and test both; the Console gets
  its own e2e smoke test (signup → instance healthy) against a local Coolify
  stand-in.
