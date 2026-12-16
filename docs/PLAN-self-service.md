# Plan: self-service Vitana.rsvp, one instance for all couples

Status: **proposal**, nothing built yet. Replaces the "one container per
couple" approach of
[`PLAN-per-customer-deployments.md`](./PLAN-per-customer-deployments.md)
(its Phase 1, the host-agnostic app, is done and stays useful).

## Goal

A couple finds `vitana.rsvp`, picks a template, creates an account, pays,
and is designing their invitation within a minute, **without us doing
anything by hand**. Sending by WhatsApp, the reminders, the thank-you and the
clean-up after the wedding all happen without us too. We keep an overview and a
few buttons (suspend, extend, refund), nothing more.

The same goes for **birthday keepsake pages** (What to build 12): a gift page
for a child's birthday, made and paid for the same way, kept for years.

## Decision 1: one instance for all couples (decided)

One deployment of the app on `vitana.rsvp`, one Postgres database, one
WhatsApp number, one SMTP account, one PostHog project. Every couple is a
`User` with their own invitations, as the data model already allows.

Why it's not a rewrite:
- The app started as a multi-user product, and that was never fully removed.
  Almost every logged-in API route already checks that the invitation or guest
  belongs to the session's user (`userId`, `requireOwnedEntity()` in
  `src/lib/apiAuth.ts`).
- Guest slugs are already unique per invitation; event slugs become unique
  per couple, under the couple's own handle (`vitana.rsvp/{couple}/{event}/{guest}`,
  below).
- Uploads already go under `users/<userId>/`.
- WhatsApp button taps carry the guest's id (`rsvp:<guestId>:<answer>`) and
  are only accepted from that guest's number, so one shared number works with
  no routing.
- The cron routes already loop over every invitation.

What we give up, and how we cover it:
- **One missed ownership check leaks another couple's guests.** Covered by
  a cross-account test suite (below) that has to pass before signup opens.
- **One release reaches every wedding at once.** Covered by release rules
  (below): migrations that never drop data, no deploys Friday to Sunday, quick
  rollback.
- **One busy couple slows the others.** Covered by per-account limits on bulk
  sends and imports. Fine at tens of weddings; revisit at hundreds.

## How it looks

```
vitana.rsvp/                     landing (visitors) or "Os meus convites" (logged in)
vitana.rsvp/demos, /templates    unchanged
vitana.rsvp/criar-conta          signup  →  /dashboard/new (wizard, pre-filled demo)
vitana.rsvp/login, /dashboard    unchanged, per couple
vitana.rsvp/conta                the couple's plan, payment, receipts, delete account
vitana.rsvp/admin                us only
vitana.rsvp/{couple}/{event}/{guest}             guest invitations
vitana.rsvp/{couple}/{event}/preview-{code}      the owner's shareable preview
```

- **Links: `vitana.rsvp/{couple}/{event}/{guest}`**, e.g.
  `vitana.rsvp/ana-e-joao/sabado/rui-silva-yeuejhjs`.
  - **The couple's handle** (`User.handle`, new, unique) is chosen at signup,
    checked live, defaulting to their names. It's the only part that has to be
    unique across couples. It must not be one of `RESERVED_SLUGS`
    (`src/lib/slug.ts`), which gains the new routes (`criar-conta`, `conta`,
    `admin`) and words we may want later (`blog`, `ajuda`, `precos`). Changing
    it later (in `/conta`, after a confirmation that says how many invitations
    were already sent) keeps the old handle as a redirect for 12 months, so
    links already sent keep working.
  - **Event slugs** become unique per couple, not globally
    (`@@unique([userId, slug])` instead of `@unique`), so every couple can
    have `sabado` and `domingo`, as the titles suggest.
  - **Guest slugs** are unchanged (name + random code, unique per invitation).
  - The route moves from `src/app/[eventSlug]/[guestSlug]` to
    `src/app/[couple]/[eventSlug]/[guestSlug]`. The single-segment demo pages
    (`/demo-…`) stay where they are. A bare `/{couple}` or `/{couple}/{event}`
    shows the static "use your personal link" page (it never says whose
    wedding it is).
  - Every place that builds a guest or preview link (about 16 files:
    `inviteUrlSuffix()`, `invitePreviewPath()`, the guest drawer, the export,
    the image invite, the cron messages…) goes through one helper,
    `guestLinkPath(couple, event, guest)`. The WhatsApp "Ver convite" button
    takes the longer suffix as it is.
  - Links get a little longer (about 15 characters). They're always sent as
    links, never typed, so that's fine.
- **Instance modes.** `INSTANCE_MODE` gets a third value, `platform`: the
  landing, demos and terms of marketing mode, plus the full app and signup.
  `marketing` and `couple` keep working until our own wedding has moved
  (below); then they're removed, along with the "use your personal link"
  page.
- **Indexing.** The landing, `/demos`, `/templates` and `/terms` are
  indexed; invitations and everything behind login never are (as today).

## Decision 2: WhatsApp from one Vitana number (to confirm)

With one instance, the app's existing WhatsApp settings simply become ours:
one WhatsApp Business number, the 7 templates approved once, Meta billed to
us and priced into the package. A couple can send from the moment they've
paid; guests see the message from "Vitana.rsvp" with the couple's names in
the text. (This reverses Q3 of the per-customer plan, "nothing goes out under
a Vitana sender".)

- The "Ver convite" button's URL base is `https://vitana.rsvp/`, the same
  for every couple, so the approved templates fit everyone with no change.
- Free-text replies from guests land in our WhatsApp inbox, not the couple's.
  The invitation and reminder already ask guests to answer with the buttons or
  the link; add "para outras questões, contacte os noivos".
- **The number's quality rating is shared**: one couple messaging people
  who don't expect it lowers it for everyone. So: daily send caps per account
  (Meta's own tier divided sensibly), sends only to guests the couple added,
  and `/admin` can pause one account's sending.
- Not planned: couples' own WhatsApp numbers (Meta Embedded Signup) and
  custom domains. Revisit only if couples ask (see Cut as bloat).

### The messages: what changes, and what's new

All templates are submitted again under our WhatsApp Business account (they
belong to an account, so the couple-number ones can't move), in `pt_PT`.

**Same for every guest template:**
- A template **footer** (fixed text, no variable): "Enviado pela Vitana.rsvp
  em nome dos noivos". The sender shown is "Vitana.rsvp" (display name to be
  approved by Meta), so the guest must see at once why we're writing.
- The voice changes from the couple's "we" to neutral or "os noivos": the
  sender is us now. Sentences that only make sense from the couple go.
- A new last line, "Para outras questões, contacte {{contacto}}.", because
  replies land in our inbox, not the couple's. `contacto` is a new optional
  setting, "Contacto para os convidados" (e.g. "Helena, 84 123 4567");
  without it, "os noivos diretamente".
- The "Ver convite" button's URL becomes `https://vitana.rsvp/{{1}}`, the
  suffix `couple/event/guest` (`inviteUrlSuffix()`).

**The 7 guest templates** (`src/lib/whatsapp-templates.ts`):

| Template | Change |
|---|---|
| `vitana_convite_casamento` | "Agradecemos que confirme a sua presença" → "Por favor, confirme a sua presença". Footer, `contacto` line. The rest already speaks for the couple ("{{casal}} têm a honra…"). |
| `vitana_lembrete_convite` | "Ainda não recebemos a sua resposta ao convite para o casamento de {{casal}}" → "{{casal}} ainda não receberam a sua resposta ao convite para o seu casamento"; "Agradecemos que confirme… de modo a podermos concluir a organização" → "Por favor, confirme… para que os noivos possam concluir a organização". Footer, `contacto`. |
| `vitana_informacao_convidado` | "Agradecemos a confirmação da sua presença" → "Os noivos agradecem a confirmação da sua presença". Footer, `contacto`. |
| `vitana_confirmacao_presenca` | "Confirmamos a sua presença no casamento de {{casal}}" → "A sua presença no casamento de {{casal}} está confirmada"; "Agradecemos a sua resposta. Junto enviamos o seu cartão" → "Os noivos agradecem a sua resposta. Junto segue o seu cartão". Footer. |
| `vitana_recusa_presenca` | "Recebemos a sua resposta ao convite para o casamento de {{casal}}… Lamentamos que não possa estar presente e agradecemos que nos tenha informado" → "A sua resposta ao convite para o casamento de {{casal}}… foi registada. Os noivos lamentam que não possa estar presente e agradecem que os tenha informado". Footer, `contacto`. |
| `vitana_agradecimento` | Already in the couple's name. Footer only. |
| `vitana_lista_presentes` | Already neutral. Footer, `contacto`. |

**New: to couples** (each also by email; WhatsApp because that's what couples
here read):

| Template | Category | When | Text (draft) |
|---|---|---|---|
| `vitana_codigo` | Authentication (Meta's fixed text and "copiar código" button) | Sign-up and every login (no passwords) | "{{1}} é o seu código de verificação." |
| `vitana_pagamento_confirmado` | Utility | Zenofy payment confirmed | "Olá {{noivos}}, recebemos o pagamento do convite de {{casal}} ({{valor}}). Já podem publicar o convite e enviá-lo aos convidados quando quiserem. O recibo está na vossa conta." Button: "Abrir a vossa conta". |
| `vitana_aviso_arquivo` | Utility | 30 and 7 days before archiving | "Olá {{noivos}}, a {{data}} ({{quando}}) o convite de {{casal}} passa a recordação: os convidados continuam a vê-lo, mas deixa de ser possível editar ou enviar mensagens, e os telefones dos convidados são apagados. Se o casamento foi adiado, mudem a data do convite antes disso." Button: "Abrir a vossa conta". |
| `vitana_aviso_eliminacao` | Utility | 30 and 7 days before deletion | "Olá {{noivos}}, o convite de {{casal}} e tudo o que contém (fotografias, mural, lista de convidados) será apagado a {{data}}. Até lá, podem descarregar tudo na vossa conta." Button: "Descarregar tudo". |
| `vitana_envio_pausado` | Utility | `/admin` pauses their sending | "Olá {{noivos}}, pausámos o envio de mensagens do convite de {{casal}}: {{motivo}}. Para o retomarmos, falem connosco pelo botão abaixo." Button: "Falar com o apoio" (our support WhatsApp). (`motivo` from a fixed list.) |

`{{noivos}}` is both first names, "Helena e Tomás": the account belongs to
the couple, not to whoever holds the main phone.

This code is how couples log in (What to build, 1), with email as the
fallback. No WhatsApp to couples who haven't paid (that would be
marketing).

**New: guests who write to the number.** Not a template: a free-text answer
inside Meta's 24-hour window, sent by the webhook when a guest writes text
instead of tapping a button: "Olá! Este número envia convites em nome dos
noivos. As mensagens escritas aqui não chegam aos noivos. Para responder ao
convite, use os botões da mensagem ou o link do seu convite. Para outras questões, contacte
{{contacto}}." The contact is that guest's couple's, when the phone matches
exactly one active guest; else "os noivos". At most once a day per number.
Messages from a couple's own phone never get it: those are support, and we
read and answer them, through the support conversation the couple templates'
"Falar com o apoio" button opens.

**Consent and opting out:**
- Meta expects people to have agreed to hear from the business. The couple
  confirms, when adding or importing guests, that their guests expect the
  invitation by WhatsApp (in the terms too).
- **Where the couple confirms it:** a checked box above "Confirmar e
  Importar" in the Excel import preview, and on "Adicionar convidado": "Estes
  convidados esperam receber o convite por WhatsApp. A mensagem chega do
  número da Vitana.rsvp em nome dos noivos." Stored with the guest
  (`whatsappConsentAt`), so it's on record per guest.
- **Opted-out numbers are flagged before and after import:** the preview
  marks a row whose phone is on the opt-out list ("Não quer WhatsApp"), and the
  guest list shows "Não quer WhatsApp · enviar à mão" on that guest, whose
  WhatsApp actions are off. The couple only learns that this number doesn't
  want WhatsApp from us, never why or from which wedding.
- A guest who writes "PARAR" or "STOP" gets: "Não voltará a receber
  mensagens deste número, de nenhum casamento. Os noivos vão ver que prefere
  não receber mensagens por WhatsApp. Se mudar de ideias, escreva INICIAR."
  ("INICIAR" takes them off the list.) They, or a guest who blocks the
  number, go on a
  `WhatsAppOptOut` list **by phone number, for every couple**, since it's
  one number: nobody sends to them again; the couple sees "não quer receber
  WhatsApp" and sends by hand. Blocks and reports lower the number's quality
  for everyone, so this also protects the other couples.

**Cost:** Meta charges per delivered template message, by category
(authentication cheapest, then utility, marketing dearest; prices per
country on Meta's rate card). The guest templates go as utility; if Meta files
the invitation as marketing, the price per message goes up and that has to go
into the package price.

**Code:** new bodies and footer in `whatsapp-templates.ts` (and their tests),
`contacto` on `Invitation`, the couple templates and their senders, the
free-text auto-answer and "PARAR" handling in the webhook, `WhatsAppOptOut`
checked by every send path.

## Decision 3: payment through Zenofy (decided)

We have no M-Pesa or e-Mola account, so payments go through
[Zenofy](https://zenofy.io/pt), a hosted checkout that takes M-Pesa and
e-Mola (and cards through Stripe) and pays the balance out to us. We never
handle the couple's money or card details.

**Cost:** Zenofy keeps **15% of each sale**; withdrawals are free (zenofy.io/pt
FAQ). For example, at 5 000 MZN a wedding we'd receive 4 250 MZN. No monthly
fee was found; to confirm when signing up.

**How it works:**
1. We create one Zenofy product per package (e.g. "Vitana – casamento").
   New products may need Zenofy's approval before their checkout goes live.
2. "Pagar" on `/conta` creates a Zenofy order for that product through
   Zenofy's API, stores it as a `Payment` row for the account, and sends the
   couple to its checkout (`?lang=pt&currency=MZN`).
3. Zenofy POSTs a webhook to `/api/payments/zenofy` when the order is
   **paid**, **refunded** or **cancelled**. The app doesn't trust the webhook
   body alone: it reads the order's state back from Zenofy's order-status API
   (with our Api-Key) and only then marks the account paid (or, on a refund,
   back to unpaid).
4. Webhook delivery is best-effort, so a cron call also re-checks recent
   unpaid orders, and `/admin` has "verificar pagamento" for a stuck one.

All Zenofy code sits in `src/lib/payments/` behind one small interface (create
an order, read its state, handle the webhook), so another provider can be added
later.

**To confirm with Zenofy before building:**
- What the 15% includes: is it their fee, a tax they withhold, or both? Do
  M-Pesa/e-Mola cost extra?
- Where withdrawals go (bank account, M-Pesa wallet), how often, and whether
  an individual can sell or a company with a NUIT is needed. Invoices
  (faturas) for couples who need one.
- Whether order webhooks are signed (the SaaS-subscription ones send
  `X-Webhook-Secret`), and the exact payload.
- A test mode, to try the whole flow without real money.

**What's free and what's paid** (proposal): signing up and designing is
free. Publishing and sending to guests need payment. One price per wedding,
valid until 3 months after the last invitation's date. Until Zenofy is set
up, the first couples can be free (beta).

## What to build

### 1. Accounts, signup and login: no password
Couples log in with **their phone number and a 6-digit code sent by
WhatsApp**. There is no password to choose, forget or reset.

- **`/criar-conta`**, two steps:
  1. **Their details:** the template (from "Usar Este Modelo" on a demo,
     which goes to `/criar-conta?modelo=<demo>` when logged out and straight
     to the existing copy flow when logged in; "Mudar" opens the gallery), the
     two names, the wedding date (optional, "pode mudar depois"), phone
     (Mozambican), email and the address (`vitana.rsvp/<handle>`, checked
     live). Problems show on the field: "Este número já tem conta · Entrar",
     an address in use with three free suggestions (`tomas-e-helena`,
     `helena-e-tomas-2027`…), a likely typo in the email domain ("Queria dizer
     gmail.com?").
  2. **Confirm the number:** the code arrives by WhatsApp (`vitana_codigo`);
     typing it creates the account and logs them in. So every account's phone
     is verified from the start.
  **Without a template** (they came from the landing page's "Criar convite",
  not a demo), the details step says "o modelo escolhem a seguir", and a
  third step follows the code: **"Escolham o modelo"**, a gallery of every
  template (each demo's real cover, name and a line about it; filters "Claros",
  "Escuros", "Com envelope"). "Ver" opens the demo full-screen, with the
  previous/next template and "Usar este modelo"; the bar at the bottom says
  "Usar <template>". "Escolher depois" lands on the dashboard list with "Falta
  escolher o modelo" at the top, and the same card shows every time they log in
  until they've picked one (the account exists already, so nothing is lost if
  they leave at this step).
  Then "A preparar o vosso convite": the account, the address, a copy of the
  demo filled in with their names and date (the existing from-demo copy), and
  they land on the invitation's dashboard as a free draft, with "Próximos
  passos" (complete the invitation, add guests, pay and publish, send) instead
  of the empty wizard.
- **The email is confirmed by a link** sent at signup ("Confirmem o email" on
  the dashboard until then). Login codes only go to a confirmed email, so a
  typo or someone else's address can't receive them.
- **`/login`:** phone → code by WhatsApp → in. "Não recebi o código" sends it
  to the account's confirmed email instead, so a WhatsApp outage, or a lost
  phone, doesn't lock anyone out. The email is required at signup for that
  reason.
- **The code** reuses `src/lib/otp.ts`: valid 5 minutes, a new one after 60
  seconds, 5 wrong tries lock that phone for 15 minutes. Codes are stored
  hashed, as today.
- **Sessions** stay as they are: a 30-day cookie, renewed while it's used,
  so most couples type a code once a month at most. "Terminar sessão em todos
  os dispositivos" on `/conta` bumps `sessionVersion`, as a password change
  does today.
- **SIM swap** (someone takes over the couple's number) is the main risk of
  logging in by phone: a login from a new browser also sends an email ("Entrou
  na sua conta num novo dispositivo… se não foi você, termine as sessões"),
  and changing the account's phone needs a code to the old number or the email.
- **"Quem pode entrar" is the account's whitelist** (`/conta`): the phones,
  and the one email, a login code may be sent to. Nothing else can log in.
  - Up to **2 phones**: the main one (from signup) and the partner's ("Telefone
    do noivo/da noiva"), each logging in with its own code to the same account.
    Stored as `LoginPhone` rows (user, phone, label, main, verified at), not
    columns on `User`.
  - **A phone is on one account only** (unique), since the phone is what picks
    the account at login.
  - **Adding a phone** needs a code sent to that phone (proving it's theirs),
    and the main phone gets a WhatsApp/email notice. Only the main phone can
    add or remove the partner's; nobody can remove the main one, only replace
    it (code to the old number or the email).
  - **Changing the email** needs a code sent to the new email.
  - **No back door:** our admin login (`ADMIN_PHONES`) can't log in as a
    couple or add a phone to their list. If a couple loses both phone and
    email, we check who they are by hand and replace the main phone from
    `/admin`, which notifies the old number and email.
  - **The login page says the same thing for any number** ("Se este número
    tiver conta, enviámos um código por WhatsApp"), so it can't be used to
    find out who has an account; codes go only to listed numbers, and the
    per-phone and per-IP limits apply either way. (Sign-up can't hide it:
    "este número já tem conta, entre".)
  - Later, if couples ask: more people (a planner, a parent) with limited
    rights. Not in v1.
- **What goes:** `User.password`, the password-change and three-step reset
  flows (`/api/auth/password`, `ResetPasswordForm`, `usePasswordReset`), and
  `login-lockout.ts` (the code's own lockout replaces it). `OWNER_PASSWORD` is
  no longer needed: `ensureOwnerCreated()` only needs `OWNER_PHONE` (and an
  email), and our own wedding's account logs in by code too.
- **Cost:** one authentication message per code, Meta's cheapest category.
- Abuse: codes limited per phone and per IP (`src/lib/rate-limit.ts`), and
  Cloudflare Turnstile on the form if bots show up (each code costs us a
  message).

### 2. Account state and limits
New columns on `User`: `plan` (`free` | `paid`), `paidUntil`, `suspendedAt`,
`archivedAt`; a new `LoginPhone` model (the whitelist above). A new `Payment` model (provider, order id,
amount, status, timestamps). One helper, `getEntitlement(user)`, answers "can
publish", "can send", "read-only"; publishing, every send path
(`/api/guests/[id]/notify`, bulk sends, the cron routes) and the RSVP reply
check it. `/dashboard` shows a banner with the state and a link to `/conta`.

### 3. Cross-account safety (must pass before signup opens)
- **Audit:** every API route under `src/app/api` and every server component
  that reads Prisma, checked to go through `requireSession()` +
  `requireOwnedEntity()` (or an explicit `userId` filter). Routes still
  doing their own check are moved onto the helper.
- **Test suite** (`src/app/api/**/cross-account.test.ts`): two users, each
  with an invitation, guests, tables, messages and uploads. For every
  authenticated route, user B calls it with user A's ids and must get 404,
  with nothing changed. A new route without an entry in the suite fails the
  test, so it can't be forgotten.
- Public routes (guest RSVP, mural, `/api/tables`, the guest "opened"
  counter) are already keyed by slugs and ids a guest only gets from their own
  link; the suite checks they return only that invitation's data.
- PostHog: events carry ids, never guest names or phones (see Analytics).

### 4. Admin (`/admin`)
- Admins are the phones in `ADMIN_PHONES` (env), so no role column and no
  way to become one from the app.
- Lists accounts: names, event links, wedding date, state, payment, guests,
  messages sent today. Actions: confirm or re-check a payment, extend, suspend
  (stops sending and publishing), pause WhatsApp sending, delete.
- No logging in as a couple. To help one, they share their screen.

### 5. Lifecycle and retention
What we keep, for how long, and what happens then. One daily job
(`/api/cron/retention`) applies it; it runs in "report only" mode for the
first weeks (logs what it would delete), and `/admin` lists what's due in the
next 30 days.

| Data | Kept | Then |
|---|---|---|
| Unpaid account (never paid) | 30 days without activity | Warning email, deleted 7 days later |
| A paid wedding | Until 3 months after its last invitation's date | **Archived** (next row) |
| Archived wedding: invitations, guest names and answers, mural, photos | Until 12 months after the wedding | Warning emails 30 and 7 days before, then **deleted** (rows by cascade from `User`, files by deleting `users/<userId>/`) |
| A birthday keepsake page: photos, dedication, messages | 10 years after its date | The owner is asked by WhatsApp and email whether to keep it; deleted if nobody answers within 90 days (What to build 12) |
| Guests' phone numbers, the message log (`SentMessage`), queued RSVP replies | Until the wedding is archived | Removed at archiving: nothing is sent after that, so they aren't needed |
| Account the couple deletes (`/conta`, any time) | — | Deleted at once, rows and files |
| A guest the couple deletes | — | Deleted at once |
| Login and signup codes (`OtpVerification`) | Until they expire | Deleted daily |
| Unused uploads (`StoredFile`, see R2) | 7 days unreferenced | Deleted |
| Payments (`Payment`: amount, date, Zenofy order, payer's name, email, NUIT if given) | As long as accounting law requires (ask our accountant; often years) | Kept after the account is deleted, detached from it (`userId` set to null, the payer's details copied onto the row) |
| Database backups | 30 days, rolling | So deleted data is gone from backups within 30 days; the privacy policy says so |
| App logs | 14 days (Coolify log rotation) | Phone numbers in logs are masked to their last 3 digits (`whatsapp.ts`, `whatsapp-rsvp-buttons.ts` log them whole today) |
| PostHog | Shortest retention PostHog offers | The couple's person is deleted with the account |

**What archiving does.** It turns a finished wedding into a keepsake: it can
still be looked at, but nothing can happen on it any more.

- **For guests**, every link keeps working and shows the invitation as it
  was: names, photos, story, programme, gallery and the mural's messages.
  What closes: the RSVP form (replaced by "O casamento já aconteceu.
  Obrigado por fazer parte."), writing on the mural, and the table lookup. A
  tap on an old WhatsApp button gets no answer, and visits are no longer
  counted.
- **For the couple**, the dashboard opens read-only: everything can be seen,
  nothing edited or sent. A banner says when it was archived and when it will
  be deleted, with **"Descarregar tudo"** (a zip with the photos, mural
  messages, guest list as the Excel export without phones, and each
  invitation as a PDF). What the couple
  can still do: remove a mural message, and delete the account.
- **Behind the scenes**, guests' phone numbers, the message log and queued
  replies are deleted, and the cron jobs and send routes skip the account.
  That's the one part that can't be undone.
- **Before it happens**, the couple gets a WhatsApp message and an email 30
  days ahead and again 7 days ahead. If the
  wedding was postponed, changing the invitation's date moves the archiving
  with it. `/admin` can postpone it too, and un-archive (everything comes back
  except the phone numbers).

Why not delete straight away: couples and guests go back to the photos and
the mural for months, and it gives the couple time to download everything.

**Guests' data in analytics:** session recording runs on guest pages today
with inputs masked, but the page's own text (the guest's name, their table) is
recorded. With every wedding in our PostHog project, recording stays on the
dashboard only, never on invitations.

**To check before opening signup:** what Mozambique's law requires of us
for personal data (Lei 3/2017 on electronic transactions has data-protection
rules; a dedicated law may apply by then) and for accounting records. The
privacy policy and terms state these periods; a lawyer and an accountant
confirm them.

### 6. Moving our own wedding in
Our wedding's data is copied into the shared database by a one-off script
(ids are cuids, so nothing collides), with our photos left where they are.
Our account gets the handle `luyben`, so our links keep working with a
plain redirect: `luyben.vitana.rsvp/*` → `vitana.rsvp/luyben/*`. Then the old instance is stopped, and the `marketing`/
`couple` modes go.

### 7. Docs
AGENTS.md and SPECIFICATION.md describe a single-tenant app with no signup and
no admin. They're rewritten with this work: accounts, entitlement, the
cross-account rule ("every query goes through the owner"), admin, payments,
the release rules. `PLAN-per-customer-deployments.md` is marked as replaced.

### 8. Trim before signup (decided)
Fewer settings means fewer things to check in the cross-account audit, fewer
looks for the phone-width e2e to cover, and fewer questions from couples. The
template sets the look; the couple keeps a few choices that matter to them.

**Gone: only made sense for one self-hosted couple**
- Settings › Avançado's "Integrações" panel (WhatsApp, storage and email
  status): couples don't see our servers' health; it moves to `/admin`.
- `INSTANCE_MODE` (`marketing`/`couple`), the "use your personal link" page,
  the "Quero este modelo" sales button (`SALES_WHATSAPP`/`SALES_EMAIL`),
  `S3_KEY_PREFIX`, and the per-instance owner and PostHog setup. These go with
  step 17 (moving our wedding in), since our current instance needs them until
  then.
- Password login, change and reset, and the wrong-password lockout (replaced
  by codes, What to build 1).
- `docker-compose.selfhost.yml` and the self-hosting part of the README.

**Gone: risky on a public platform**
- Background music and synced lyrics (`MusicSettings`, `MusicPlayer`,
  `LyricsEditor`, `LyricsOverlay`, `Invitation.musicUrl` and the lyrics
  fields, about 800 lines): couples would upload commercial songs, and we'd be
  publicly hosting copyrighted files. Royalty-free tracks of our own could
  come back later as a separate feature.

**Gone: style choices the template now makes**
- Cores (custom colours) and Layout da página.
- The ~15 editable section titles and texts: only the welcome text, the story
  and the couple's message stay editable.
- The verse and the couple note as separate sections: merged into one
  optional "Mensagem dos noivos" (a text and an optional reference).
- Vídeo do Casal.
- The RSVP card's Claro/Escuro choice (`rsvpCardTheme`): the template decides
  it. Each template gets a card theme in `src/lib/templates.ts` (the dark ones,
  such as Mpingo Real, Gorongosa and Capulana Viva, dark; the rest light), the
  same way it already sets the invitation's colours. The theme only ever
  changed the Moldura card; Foto inteira looks the same either way. The
  **style** choice (Moldura or Foto inteira) stays the couple's.

**Gone: code nothing can reach any more**
- The "editorial" and "card" page layouts (`src/lib/layouts.ts` and their
  branches in `WelcomeHeader`, `SectionTitle`, `TemplateMiniPreview`, the OG
  image route): every template uses "classic", and "Layout da página" is cut
  above, so no new invitation can get them.
- The light/dark switch on guests' invitations (`InviteNavigation`,
  `InviteClient`): the template decides the look.

**Kept** (a couple's own choice, as today): the RSVP card's style (Moldura or
Foto inteira), Forma da foto, Efeito especial,
the cover style (envelope, gatefold, clean, hero, wax seal), the "seal" image
invite and the calendar message editor.

**How it's removed**
- **Controls first:** the settings go from the dashboard, the API stops
  accepting them, and new invitations never get them.
- **Rendering later:** invitations keep showing what they already have stored
  (as with `customColors` before), which today is only our own wedding. Once
  our wedding is archived (step 1), the rendering code, the columns
  (`prisma migrate`, never `db push`) and their tests go too, with our OK that
  our keepsake changes slightly. AGENTS.md §6 (never change how an existing
  invitation looks) gets this exception written in.
- Templates stay as they are: each keeps its layout, colours, cover and
  effect; only the couple's ability to override them goes.
- `src/lib/templates.test.ts`, the e2e list of demos and the demos themselves
  (`demo-marfim` shows the verse and couple note) are updated with it.

### 9. Design rules for the new screens (from the impeccable critique)
The new screens were critiqued with the impeccable and taste skills (25/40,
snapshot in `.impeccable/critique/`), then redrawn to these rules. They extend
today's dashboard; they don't restyle it.

**Wording (one fact, one wording)**
- The couple is addressed as *vós* everywhere ("Entrem", "Confirmem",
  "Bem-vindos"); guests stay *você* (the WhatsApp templates already are).
- The couple's name order is stored at creation, never left null: signup shows
  "Os vossos nomes aparecem assim: Helena & Tomás" with "Trocar a ordem", and
  writes `Invitation.nameOrder`. Today a null order puts the groom first almost
  everywhere but the bride first on some dashboard labels and the gatefold
  cover, which is how the mockups first came out inconsistent.
- One label per thing: "Números" (desktop tab and page), "Ver convite",
  "Usar este modelo", "Terminar sessão em todos os dispositivos", "Falar com o
  apoio". Sentence case everywhere (also "Pré-visualização da importação" and
  the demo's "Usar Este Modelo", today title case).
- Buttons are a verb and an object ("Completar o convite", "Mudar modelo",
  "Abrir conta", "Enviar código por WhatsApp"); no bare "Fazer", "Ver",
  "Continuar".
- No jargon couples don't use: no "PostHog", ".zip" or "browser" on their
  screens (admin may say PostHog).
- Map links in the invitation message become short links of ours,
  `vitana.rsvp/m/<code>`, redirecting to the place's map, instead of ~100
  characters of encoded Google Maps URL per moment.

**High-stakes moments**
- Payment has four states on `/conta`: por pagar ("Pagar 5 000 MZN"), a
  aguardar ("Já paguei — verificar", "Escolher outro método", resumes after a
  dropped connection, never charges twice: the same Zenofy order is reused),
  não concluído ("Não foi cobrado nada", "Tentar pagar outra vez") and pago.
  Paying doesn't publish: publishing stays its own step.
- Changing the address asks first, with the number of invitations already sent
  and the 12-month redirect.
- "Apagar a conta" is a separate card with what it deletes, a link to
  "Descarregar tudo", and a confirmation where they type their address.
- Wherever support is mentioned there's a "Falar com o apoio" button.
- Login lockout shows a live countdown and "Receber o código por email" as a
  button; code screens have one way back ("Mudar o número").

**Colour**
- The error colour only for errors; information notices are neutral with an
  accent icon; warnings use `--warn`. Destructive actions are `--error` with a
  trash icon; ordinary edits stay the accent.
- Code boxes are neutral until focused; "Arquivado" is a neutral tag.
- One data colour (the accent `--p`), no violet in charts; violet stays only
  where today's brand gradient already is (primary buttons), as in the live
  dashboard's darker `--p2: 280 65% 50%`, which keeps white text AA.

**Layout and type**
- Nothing below 12px (bottom-nav labels included: sentence case, 12px, as a
  change to today's 10px uppercase nav); one heading order (h1, h2, h3); no
  small label above a heading; at most one card deep (groups inside a card use
  dividers); radii 10/14/20/pill; type 12/14/16/18/22/28.
- Every new screen is checked at 320 and 375px (added to the e2e list) and
  passes with no overflow or cut-off text; long addresses shorten with an
  ellipsis, never wrap mid-word.
- Navigation: desktop gets a "Números" tab; on phones the bottom bar keeps
  Início, Convidados, Mensagens, Mural, Editar, and "Números" opens from a
  card on Início.

**Screens**
- First dashboard: one primary action ("Completar o convite"), "Próximos
  passos" without strike-through, and no "+ Criar Novo Convite" until the
  first invitation has a template.
- Template gallery: one action per card (open the preview); choosing happens
  in the preview, with the couple's own names and date already in it.
- Números: "Convites" (guests) and "Pessoas" (71 de 119 vêm) apart, never on
  one scale; answers as one running total with the deadline; "Para fazer
  agora" first on phones; each fact stated once; everything from our own
  database, so it's always up to date.
- Guest import (today's dialog): errors listed in full, not in a small
  scrolling box; the buttons stacked full width on phones; stat tiles
  "Pessoas / Vêm / Pendentes / Não vêm" so they don't break mid-word; the
  WhatsApp consent box starts unticked (without it the guests are imported
  and sent by hand); "Sem WhatsApp" shown in the row's action column. On
  phones the preview table should show name and phone stacked rather than
  scroll sideways.
- Archive: the deletion date in a warning notice, what "Descarregar tudo"
  contains and its size.

**Kept on purpose** (flagged by the detector, but today's look): the brand
gradient ending in violet, the primary button's pink shadow, the heart tile
above the login heading, and WhatsApp's own interface in the chat mockups.

### 10. Experience improvements (decided)
None of these exist today. They're ordered by value for effort.

**1. Delivered and read ticks.** Meta already reports `delivered` and `read`
statuses to `/api/whatsapp/webhook`; today only `failed` is used
(`src/lib/whatsapp-delivery.ts`). Store them on `SentMessage`
(`deliveredAt`, `readAt`) and show ✓ / ✓✓ / "Lido" next to each guest in
Mensagens, with a new list "Leram e não responderam", the best target for a
reminder. Guests who turned off read receipts show only as delivered; the UI
never claims "not read".

**2. Add guests from the phone.** Besides the Excel file:
- **From contacts:** "Escolher dos contactos" uses the Contact Picker API
  where the browser has it (Chrome on Android): the couple ticks people, and
  names and numbers arrive in the same preview as the import (duplicates and
  invalid numbers flagged there). Hidden where unsupported.
- **Paste a list:** one guest per line ("Rui Machava 84 123 4567", "Ana Sitoe,
  +351 912 345 678, 2"), read by the same parser as the import
  (`src/lib/guests/bulkImportParsing.ts`), same preview, same consent box.

**3. Wedding-day mode for guests.** On the wedding day the guest's invitation
opens on "Hoje": their table, the programme with "agora" and "a seguir", the
map links. No offline cache (a service worker is too much to build and debug
for one day): the "Hoje" view is small, loads first, and uses only the small
photo copies, so it opens on a weak signal. On slow connections or with the browser's
data saver (`Save-Data`), the invitation loads only the small photo copies and
skips the cover video and large gallery images.

**4. Try a template with your own names.** On every demo, "Ver com os nossos
nomes": two names and a date, applied to the demo in the browser (no server,
no account, works on the brand site), then "Criar convite" takes them into
`/criar-conta` with the template, names, order and date filled in.

**5. Safer first send.**
- **"Enviar primeiro para mim":** the invitation template to the couple's own
  phone (with their own name as the guest), before the first send to guests;
  the Messages tab suggests it until it's been done once. Uses the same path as
  the thank-you test send.
- **Scheduled sending:** "Enviar agora" or "Agendar" (a date and time, Maputo
  time) for any bulk send. A `ScheduledSend` row (invitation, guests, kind,
  when) that the existing cron picks up; big lists go out in batches, which also
  respects the shared number's per-account daily cap. Cancel any time before it
  starts.

**Small, everywhere.** Undo instead of "are you sure?" for deleting a guest, a
table or a mural message: the item is hidden at once with "Convidado apagado ·
Desfazer" for 10 seconds, then deleted. Confirmations stay only where undo is
impossible (deleting an invitation or the account).

### 11. Cut as bloat (decided)
Taken out of this plan because they cost more to build, run and support than
they give couples now. Any of them can come back as its own proposal once
couples ask for it.
- **PostHog extras:** the PostHog half of the couples' "Números" (visits,
  sections viewed, devices: it needed a server-side PostHog key, saved queries
  and caching), PostHog group analytics (a paid add-on; event properties do the
  job) and two of the four internal dashboards ("Convidados", "Casamento").
- **The weekly WhatsApp summary:** it repeats "Números" and "Leram e não
  responderam", needed a new Meta template and an exception to AGENTS.md.
- **Guests' photos after the wedding:** a public upload form on every guest
  link, with moderation, storage and abuse to handle.
- **QR check-in at the door:** the printed door list already does the job; it
  added a public reception mode and a change to the confirmation card.
- **Family suggestions:** a public form for people who aren't the couple,
  with an approval queue and abuse limits; adding from contacts or a pasted
  list already makes adding guests fast.
- **The offline cache for the wedding-day view** (the "Hoje" view stays).
- **"Guardar mais um ano":** a second product with its own price and payment;
  weddings archive and delete on schedule.
- **Couples' own WhatsApp numbers (Embedded Signup) and custom domains.**
- **In the app:** the unreachable "editorial" and "card" layouts and the
  guests' light/dark switch (Trim before signup).

### 12. Birthday keepsake pages (decided)
A second kind of page, built on the same invitation engine: a page made as a
gift for a child's birthday, kept as a keepsake ("guardada até seres grande o
suficiente para a ler"). The model is the page we made for Ayla's first
birthday (`ayla.vitana.rsvp`, built outside this repository): a cover ("Uma
prenda para ti", "Abrir a prenda"), a dedication ("Para ti"), a photo gallery
("O primeiro ano da Ayla") and a message wall ("Mensagens para a Ayla").

**What it reuses, unchanged:** the opening covers, the gallery and its
lightbox, the mural (moderation, emoji row), the bottom navigation, uploads
and their safety rules (R2), accounts, login by WhatsApp code, payment,
`/admin`, analytics and the cross-account rules.

**What's new**
- **`Invitation.kind`:** `wedding` (every page today) or `birthday`. The kind
  decides which sections exist and which fixed texts they use, never a
  free-text field (in line with the trim):
  - **Sections of a birthday page:** cover, dedication, gallery, messages.
    No RSVP, programme, tables, gift list, countdown or couple section;
    `InviteClient` stops always adding `rsvp` and `couple-intro` and asks the
    kind instead.
  - **Fixed texts per kind** (`src/lib/page-kinds.ts`, one table): for a
    birthday, "Uma prenda para ti", "Abrir a prenda", "Para ti", "O primeiro
    ano da {nome}" (or "O {n}.º ano"), "Mensagens para a {nome}", "Deixar uma
    mensagem", "Seja a primeira pessoa a escrever — {ela/ele} lê quando for
    grande.", and a birthday emoji row (🎂 🎈 🥳 ⭐ 🧸 🍰 🎉 🚀 💙 🌱) in
    place of the wedding one.
- **Who and from whom**, as fields, not bride/groom reused: the child's name,
  how they're referred to (ela/ele, for the fixed texts), the birthday being
  celebrated ("1 ano") and its date, who the gift is from ("Tio Ben e Tia
  Luy", shown as "Com muito amor"), and the dedication text (the one free text,
  like "Mensagem dos noivos" on a wedding).
- **A public page:** a birthday page has no guests and no RSVP, so it opens
  for anyone with its address, `vitana.rsvp/{handle}/{page}` (two parts; for a
  wedding that address stays the "use your personal link" page). Never
  indexed. It's shared by copying the link or the phone's own share sheet
  ("Partilhar"); there's no guest list and no WhatsApp sending.
- **Messages from anyone with the link:** moderation is on by default for
  birthday pages (the owner approves each message before it shows), with the
  existing rate limits per IP. Messages can be written for a year after the
  date, then the wall becomes read-only.
- **Templates:** new template ids for birthdays (AGENTS.md §6: a new look is a
  new id), starting with one in the style of Ayla's page; birthday demos join
  the gallery, filtered by kind. Wedding templates don't change.
- **Signup:** the first question becomes "O que querem criar?": "Convite de
  casamento" or "Página de aniversário". A birthday page asks for the child's
  name, the birthday and the date, and who it's from, then the template.
  Everything after (code by WhatsApp, `/conta`, payment) is the same; "Os
  vossos nomes" wording follows the kind.
- **Números for a birthday page:** visits and messages only.
- **Payment:** its own Zenofy product and price (open question), one payment
  per page.
- **Retention: a keepsake lasts.** A birthday page holds no guest phone
  numbers, so the wedding schedule (archive at 3 months, delete at 12) doesn't
  apply. Proposal: kept for 10 years after the date, then the owner is asked by
  WhatsApp and email whether to keep it; deleted only if nobody answers within
  90 days. "Descarregar tudo" works for it as for weddings. The privacy policy
  says so, and that message authors can ask for their message to be removed.
- **Music and the light/dark switch stay cut** for both kinds (the trim):
  Ayla's page has both today, and loses them when it moves in.

**Moving Ayla's page in:** it becomes a birthday page in our own account
(`vitana.rsvp/luyben/ayla`), with its photos and any messages copied over, and
`ayla.vitana.rsvp` redirects there for good. It's the first birthday template's
reference and our own test page.

**Analytics and admin:** every event also carries `page_kind`; `/admin` shows
the kind and filters by it; the "Negócio" dashboard splits sign-ups and
payments by kind.

## Photos and files on R2

**How it works today** (`src/app/api/upload/route.ts`, `src/lib/storage.ts`):
the couple's browser sends the file to the app, which checks its type and size
(images ≤ 10 MB; audio, up to 15 MB today, is no longer accepted once music
is cut), stores it in the bucket as
`users/<userId>/<random id>.<ext>`, and stores an 800px WebP small copy next to
it (`<id>.w800.webp`, `src/lib/photo-variants.ts`). The full public URL is
saved on the invitation. Guests load the photos straight from R2's public
domain, never through the app. Generated images (image invite, RSVP card,
WhatsApp headers) aren't stored: they're drawn when asked for.

That already fits one shared bucket: every couple's files sit under their own
`users/<userId>/` folder, and the names can't be guessed.

**For the shared instance:**
- **One bucket for production** (`vitana-media`), another for staging. No
  `S3_KEY_PREFIX`. Objects are private to write (only the app's API token,
  scoped to that bucket) and public to read.
- **A domain of our own for it from day one: `media.vitana.rsvp`** (an R2
  custom domain, so it goes through Cloudflare's cache), never the `r2.dev`
  address. The URL is saved in the database with every photo, so it must
  never change.
- **Cache forever:** uploads get `Cache-Control: public, max-age=31536000,
  immutable` (a name is never reused, so a file never changes). Today none is
  set.
- **Remove location data:** phone photos carry GPS position and camera details
  (EXIF), and today the original is served as uploaded. With strangers'
  weddings on a public bucket, photos are re-encoded on upload (`sharp`,
  already used for the small copies): turned upright, metadata dropped, at most
  2400px wide. Smaller downloads for guests too.
- **A record of every file:** a `StoredFile` row (key, user, size, kind,
  created, last used). It gives:
  - **a quota per account** (proposal: 300 MB, about 60 photos),
    so nobody can use us as free hosting;
  - **clean-up of orphans:** today a photo that is replaced, or uploaded and
    never saved, stays in the bucket forever (only deleting a whole
    invitation removes files). A daily job deletes files no invitation has
    referred to for 7 days;
  - the storage used, on `/admin`.
- **Deleting an account** deletes everything under `users/<userId>/` (list and
  delete by prefix), whatever the records say.
- **Upload rate:** the per-IP limit (10 a minute) stays, plus one per
  account, so a couple on a shared café Wi-Fi isn't blocked by someone else.
- **Uploads still go through the app.** A couple uploads a few dozen files
  once, so it's not a load problem, and it keeps the checks and the re-encoding
  in one place. Direct-to-R2 uploads (presigned URLs) only if that changes.
- **Our wedding's photos** stay where they are. Their URLs are already in our
  rows and keep working. Only files under the production bucket's domain are
  cleaned up or counted, so they're never touched by mistake.
- **Backups:** R2 deletes are final. The clean-up job only deletes what has
  been unused for 7 days and is logged; a weekly copy to a second bucket is
  optional and cheap.

**Cost:** R2 charges for storage only, not for guests downloading (no egress
fees): about $0.015 per GB a month after the first 10 GB free; writes and reads
are within the free monthly allowance at our size. A wedding is ~50–150 MB
before re-encoding, ~20–40 MB after, so 1 000 weddings is roughly 20–150 GB:
**$0–2 a month.**

## Analytics: PostHog for every couple

One PostHog project for the whole platform. Every event says which couple
and which invitation it belongs to, so the same dashboards show all couples
together, or one couple with a filter. Couples never log in to PostHog (they'd
see each other): they get **their own dashboard inside the app**, below.

**Telling couples apart (multi-tenancy):**
- Every event carries `account_id` (the couple's `User.id`), `account_handle`
  and `invitation_id`, on the client (`posthog.register()` on the invitation
  page and the dashboard) and on the server (`captureServerEvent()` takes
  them). Plain event properties, so filtering and breakdowns work on any plan.
- **Guests stay anonymous**: no `identify()`, no person profiles
  (`person_profiles: "identified_only"` already). Each guest event carries
  `guest_id` (an id that means nothing without our database), so "unique
  guests who opened" is a count of distinct `guest_id`. **No names or
  phones**: `invite_feature_used` sends `guestName` today; that goes.
- Couples are identified (`identify(user.id)`, as today) with their handle
  and plan, not their phone.
- Our own accounts (`ADMIN_PHONES`) and the demos are marked
  (`is_internal`, `is_demo`) and left out by the project's test-account filter.

**Events** (names in English, as today; all with the ids above):

| Who | Events |
|---|---|
| Couple | `account_signed_up`, `email_verified`, `invitation_created` (template, from demo?), `invitation_published`, `guests_added` (how: one by one, Excel), `payment_started`, `payment_completed`, `payment_refunded`, `account_archived`, `account_deleted` |
| Sending (server) | `whatsapp_message_sent` (kind, success, already sent today), `whatsapp_message_failed` (Meta's delivery failure, from the webhook), `whatsapp_paused` |
| Guest | `invite_opened` (first time or again, from the existing open count), `invite_cover_opened`, `invite_section_viewed` (section), `rsvp_submitted` (answer, how many come, success: already sent, gains ids), `rsvp_button_tapped` (server, WhatsApp), `guestbook_message_posted`, `table_looked_up`, `calendar_added`, `map_opened`, `invite_feature_used` (theme, nav… as today, without music) |

**Dashboards** (created in PostHog once the events flow; definitions kept in
`docs/analytics.md` so they can be rebuilt):
1. **Vitana – Negócio** (all couples): sign-ups, published, paid, revenue
   (from `payment_completed`), the funnel sign-up → invitation created →
   guests added → published → paid, which templates are picked, weddings
   active this week.
2. **Vitana – WhatsApp** (all couples): sent and failed per day and kind,
   failure reasons, the couples sending most today (the shared number's daily
   limit and quality rating).

One couple's numbers are in `/admin` and in their own "Números"; guests'
behaviour across all couples can be looked up in PostHog when needed, without a
standing dashboard.

**The couple's own dashboard: "Números"**

A new tab in each invitation's dashboard (`/dashboard/[id]/numeros`), with a
switch for "os dois" when the couple has more than one invitation. It answers
"how is it going?" and points to what to do next. It reads **only our
database** (exact, live, no PostHog key on the server, no rate limits):
   - the funnel: guests → invitation sent (WhatsApp or by hand) → opened →
     answered → people coming (`peopleComing()`), in numbers and %;
   - answers per day up to the RSVP deadline (`Guest.respondedAt`), with the
     deadline marked;
   - the same funnel per guest group ("Família da Noiva", "Amigos do
     Noivo"…);
   - lists to act on: opened but not answered, not opened after 3 days,
     messages that failed, each linking to Mensagens with those guests
     selected;
   - mural messages, seats filled per table, gift-list message sent.
   One small addition: `Guest.firstOpenedAt`, for "time from sending to
   opening".
After the wedding it becomes a keepsake summary ("Os números do vosso
casamento": guests, who came, mural messages, visits from `Guest.openedCount`), still there when the
wedding is archived, and in "Descarregar tudo".

**Privacy and retention:** session recording only on the dashboard, never on
invitations (Retention); IP addresses anonymised in the project settings
(`anonymize_ips`, off today); shortest event retention PostHog offers; a
deleted account's events and person are deleted too.

## Release rules (one deploy reaches every wedding)

- **`prisma db push --accept-data-loss` → `prisma migrate deploy`** with a
  committed PostgreSQL baseline. A rename is two releases (add, copy, then
  drop). **Blocker before the first paying couple.**
- Nightly `pg_dump` to the bucket (Coolify's scheduled backups), and one
  restore tested.
- No deploys Friday to Sunday (wedding days), unless it's a fix.
- Every deploy is an immutable `sha-` image tag, so rolling back is one click
  in Coolify.
- CI (type-check, lint, unit, e2e, cross-account suite) green before main.
- A staging copy of the app (its own database, `INSTANCE_MODE=platform`, no
  WhatsApp) to try migrations on before production.
- Uptime monitors on `/api/health` and `/api/health/whatsapp`; the four cron
  calls (`rsvp-reminder`, `table-reveal`, `thank-you`, daily, `rsvp-replies`
  every 10 min) as Coolify scheduled tasks; one extra for Zenofy re-checks and
  the lifecycle jobs.
- One app process for now: the rate limits and the webhook's "already
  handled" set live in memory. Running two replicas means moving those to
  Postgres first.

## Capacity (measured)

Measured on a production build (4 vCPU, SQLite, load generator on the same
machine; Postgres in production should be similar), with the `demo-marfim`
invitation, one of the heaviest, and 300 guests:

| What | One app process |
|---|---|
| Guest invitation page | ~50 pages/s (p50 ~0.9 s at 50 at once, no errors) |
| Invitation/WhatsApp image drawn | ~20 images/s (~45 ms of CPU each) |
| Memory under load | ~0.8 GB |

Photos come from the bucket, not the app, so they don't count.

What that means:
- A wedding of 300 guests sees a few thousand page views over its whole
  life, and its busiest hour (the invitation just sent) is ~600 views, i.e.
  0.2/s. Keeping the app under a quarter of its ceiling (~12 pages/s), **about
  70 weddings can have their busiest hour at the same time**, which in practice
  means **several hundred weddings in progress at once (~100 000+ guests)** on
  one process, and well over a thousand weddings a year as they finish.
- Sending 300 invitations draws 300 images: ~15 s of CPU. Not a limit.
- The database stays small: 1 000 weddings × 300 guests is 300 000 rows.
- **The real limit is Meta's, not the server's**: a WhatsApp number can
  start conversations with only so many people a day (roughly 2 000, then
  10 000, 100 000, unlimited, rising as the number is used with good quality).
  At 10 000 a day, ~30 weddings of 300 can send their invitations on the same
  day. Per-account caps (Decision 2) keep one couple from using it all.

Server: 4 vCPU / 8 GB is plenty to start. One Node process uses one core,
so to use more cores, run 2+ replicas, which first needs the in-memory rate
limits and webhook dedupe moved to Postgres (Release rules).

## Order of work

| # | What | Size | Unblocks |
|---|---|---|---|
| 1 | Archived mode + "Descarregar tudo" (for our own wedding first) | M | Keepsake for us; lifecycle later |
| 2 | `migrate deploy` + baseline, backups, staging | M | Any paying couple |
| 3 | Trim (What to build 8): remove the settings and their API fields; rendering code after our wedding is archived | M | A smaller app to audit, test and support |
| 4 | Cross-account audit + test suite | M | Opening signup |
| 5 | R2: `media.vitana.rsvp`, cache headers, re-encode without EXIF, `StoredFile` + quota + orphan clean-up | M | Strangers' photos safe and bounded |
| 6 | Design rules (What to build 9) applied to every new screen, the import dialog fixes, short map links | M | Screens couples can use alone |
| 7 | `platform` mode, signup and login by WhatsApp code, `LoginPhone` whitelist, couple handle + `/{couple}/{event}/{guest}` links, `User` state, entitlement checks, `/conta` | L | **First self-service couple** (free beta) |
| 8 | Zenofy checkout + webhook + re-check, `Payment` | M | **Paying couples** |
| 9 | WhatsApp under our number: guest templates reworded + footer + `contacto`, couple templates, auto-answer, opt-out list; submit all to Meta | M | Sending from the shared number |
| 10 | `/admin`, per-account send caps, WhatsApp pause | M | Running it without the database console |
| 11 | Couple's "Números" tab, from our database | M | Couples see how their invitations are doing |
| 12 | Analytics: ids on every event (no guest names), the new events, two dashboards | M | Measuring guests and couples |
| 13 | Experience 1, 2 and 5: delivered/read ticks, guests from contacts or a pasted list, send-to-me-first and scheduled sending, undo | M | Everyday use without friction |
| 14 | Experience 3 and 4: the wedding-day "Hoje" view (no offline cache) and data saving; try a demo with your own names | M | Guests on the day; couples before signup |
| 15 | Retention job (draft clean-up, archive with phones removed, delete, warnings), masked phone logs, no recording on invitations, privacy policy | M | Hands-off after the wedding, guests' data not kept longer than needed |
| 16 | Birthday keepsake pages (What to build 12): `Invitation.kind`, the kind's sections and fixed texts, public two-part link, birthday fields and template, signup choice, keepsake retention | L | A second kind of page for customers |
| 17 | Move our wedding and Ayla's page in, drop `marketing`/`couple` modes and the rest of the self-hosting setup, rewrite AGENTS.md/SPECIFICATION.md | S | One codebase story |

Steps 1–4 are useful whatever happens next. After step 7 couples can try it;
after step 8 they can pay.

## Open questions for you

1. **WhatsApp:** OK to send from one Vitana number (reverses Q3)?
2. **Price:** what does a wedding cost (Zenofy keeps 15%), and does it include
   WhatsApp messages (we pay Meta per delivered message)?
3. **Free tier:** design free, pay to publish and send? Free beta for the first
   couples?
4. **Retention:** archive 3 months after the wedding, delete after 12?
5. **Birthday pages:** what do they cost? Is "kept 10 years, then we ask" the
   right keepsake rule? Only children's birthdays, or any birthday?

## Risks

- **A cross-account bug** is the worst failure: another couple's guest list.
  The test suite and the "every query through the owner" rule are the
  defence; a later option is Postgres row-level security as a second layer.
- **Meta:** a shared number's quality rating and daily limit are shared.
  Per-account caps and pausing, above.
- **A bad release on a wedding weekend:** release rules, above.
- **Support load** moves from setup to "how do I…". The dashboard's hints
  carry most of it, plus a WhatsApp support contact on `/conta`.
