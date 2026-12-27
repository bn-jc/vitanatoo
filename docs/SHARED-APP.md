# The shared app on vitana.rsvp

One deployment serves the brand site and every customer's invitations and
dashboard: `INSTANCE_MODE=platform`. Customers sign up themselves at
`/criar-conta` and log in with a WhatsApp code. Each customer has a **handle**, and every
link of theirs starts with it:

| What | Link |
|---|---|
| A guest's invitation | `https://vitana.rsvp/{handle}/{event}/{guest}`, e.g. `vitana.rsvp/ayla/aniversario-da-ayla/rui-matola-xpssvcnj` |
| The invitation's preview | `https://vitana.rsvp/{handle}/{event}/preview-{code}` |
| The customer's dashboard | `https://vitana.rsvp/dashboard` (after logging in at `/login`) |

Couples' own instances (`INSTANCE_MODE=couple`, `<couple>.vitana.rsvp`) keep
working as before, with `/{event}/{guest}` links.

## Deploying (Coolify)

Replace the `marketing` deployment on `vitana.rsvp` with this one: same image,
these variables.

| Variable | Value |
|---|---|
| `INSTANCE_MODE` | `platform` |
| `APP_URL` | `https://vitana.rsvp` |
| `DATABASE_URL` | a PostgreSQL database for the shared app (it gets every customer's data) |
| `JWT_SECRET` | a random secret: `openssl rand -hex 32` |
| `ADMIN_SECRET` | optional: another random secret, only for creating customers from a script |
| `CRON_SECRET` | for the scheduled reminders, table reveal, thank-you, reply queue and retention |
| `S3_*` | storage for photos; every customer's go under `users/{id}/` |
| `META_WHATSAPP_PHONE_NUMBER_ID`, `META_WHATSAPP_ACCESS_TOKEN`, `META_WHATSAPP_APP_SECRET`, `META_WHATSAPP_VERIFY_TOKEN` | the Vitana WhatsApp number, shared by every customer |
| `SALES_WHATSAPP` / `SALES_EMAIL` | where the brand pages' contact links go (a demo's "Usar Este Modelo" goes to `/criar-conta` instead); a blank number uses `VITANA_WHATSAPP` (`src/lib/instance-mode.ts`) |
| `ZENOFY_API_KEY`, `ZENOFY_PRODUCT_ID`, `ZENOFY_WEBHOOK_SECRET` | optional: customers pay for their plan online (Paying online, below); `ZENOFY_API_URL` only if Zenofy gives another address than `https://api.zenofy.io` |
| `POSTHOG_KEY` | as before (optional) |

Leave `OWNER_PHONE`/`OWNER_PASSWORD` unset: on the shared app, customers sign
up themselves (below).

On Meta's side:
- The webhook is `https://vitana.rsvp/api/whatsapp/webhook`.
- Every template's **"Ver convite"** URL button must be `https://vitana.rsvp/{{1}}`. The app fills in `{handle}/{event}/{guest}`.
- The birthday templates to submit are in `docs/whatsapp-birthday-templates.md`.

## Signing up and logging in

There are no passwords on the shared app: a phone number is the account, and
a 6-digit code by WhatsApp proves it's theirs.

- **`vitana.rsvp/criar-conta`** (the landing page's "Criar convite"):
  1. **Details:** name, phone (Mozambican), email and their address
     `vitana.rsvp/<name>`. The address is checked as they type, and taken ones
     get free suggestions. A phone that already has an account says "Entrar".
  2. **Confirm the number:** the code arrives by WhatsApp. Typing it creates the
     account, logs them in and opens "create your invitation".

  Coming from a demo's "Usar Este Modelo", or from a template chosen on
  `/templates`, it goes on to that instead (`?next=`): a draft copied from the
  demo, or "create your invitation" with the template already chosen.
- **`vitana.rsvp/login`** (the landing page's "Entrar"): phone, then the code by
  WhatsApp. The page answers the same whether or not the number has an
  account, so it can't be used to find out who's a customer.
- **The code:** valid 5 minutes, a new one after 60 seconds, 5 wrong tries lock
  that number for 15 minutes; only a hash is stored. Requests are also limited
  per address.
- **WhatsApp is required.** Without `META_WHATSAPP_*`, a live server can't send
  codes, so nobody can sign up or log in: the page says the code couldn't be
  sent. In development the code appears in the server log instead.
- **Accounts created with the admin route** below log in by code too; a
  password given there is no longer used.

### The code template (Meta)

Submit once, on the Vitana number, in WhatsApp Manager › Modelos de mensagem:

| Field | Value |
|---|---|
| Name | `vitana_codigo` |
| Category | **Autenticação** |
| Language | Português (Portugal), `pt_PT` |
| Code delivery | **Copiar código** |
| Security recommendation | on ("Por motivos de segurança, não partilhe este código.") |
| Expiry | on, **5 minutos** |

Meta writes the text itself ("*123456* é o seu código de verificação."). The app sends the code as
its only variable and again for the copy button (`buildLoginCodePayload()`).

## The admin page: `vitana.rsvp/admin`

Lists the customers, one row each (name, number, plan, invitations), and opens
a row in place for the rest. Search by name, any of their numbers, address,
email or invitation, or show only those **Sem plano** or **Por publicar** (with
invitations, none published), or one plan's customers. **Ordenar por** puts the
newest first, the next event first (its date shows in the row), or goes by
name. It shows 25 at a time (**Mostrar mais** adds more); the search looks at
every customer. **Criar cliente** (at the top) opens the form: name, phone,
optional email and their address, checked as you type with suggestions. Each
customer's row has **Copiar mensagem de entrega**, to send them when their
account is ready: where to log in, with which number, and where their
invitations live.

**Who can open it:** only admin accounts, the numbers in `ADMIN_PHONES`
(comma-separated, e.g. `842217064`). Such an account logs in at `/login` like
any customer, by phone and WhatsApp code, and then opens `/admin`. A customer
can't change their own number, numbers are unique, and an account needs a code
sent to its number, so only that phone's owner gets in. Anyone else logged in
gets a 404; someone logged out is sent to the login first. It exists only on
the shared app, and is never indexed.

A new admin number needs an account first: create it from `/admin` (by an
existing admin), with the script below, or at `/criar-conta`; then add the
number to `ADMIN_PHONES` and restart.

**Helping a customer:** in each customer's row, their invitations (type, date,
guests, published or draft) with **Ver convite** (the preview) and **Abrir
painel**, which opens that invitation's dashboard as the customer: you can
edit anything they can, and what you change is saved on their invitation. A
yellow banner shows whose account you are in, with **Voltar à administração**
to go back. It ends by itself after 8 hours, and at once if your number is
taken off `ADMIN_PHONES`. Each time, the server log notes which admin opened
which customer.

**Numbers that log in:** a customer's row lists them. **Adicionar número**
lets another phone log in to the same account with its own WhatsApp code (the
other partner's, say), able to do everything in it. **Tornar principal** makes
an added number the account's own, to hand an account over; the old one still
logs in until you take it off (**Retirar**). Taking a number off or changing the
main one logs everyone out of that account. A number belongs to one account
only, and admin accounts can't have added ones, as being an admin goes by the
account's number (`src/lib/login-phones.ts`).

**Changing a customer's address:** **Mudar endereço**, in their row, changes the
name their links start with (`vitana.rsvp/{endereço}/…`), under the same rules as
when signing up. All their invitations get it, and links already sent redirect
to the new one (`src/lib/change-handle.ts`, `InvitationFormerHandle`), even if
another customer takes the old address later.

**Moving an invitation to another customer:** **Mover para outro cliente**, on
an invitation in a customer's row, hands it to the account you find and pick (e.g. one you
built in your own), with its guests, tables, mural, message history and photos
(`src/lib/move-invitation.ts`). Its links get the new owner's address, and
those already sent redirect to it (`InvitationFormerHandle`). It stops sharing
its mural with the old owner's other invitations. A plan that doesn't fit it
(type of event, number of invitations or people) refuses it, said as soon as
the customer is picked, so change the plan first; an account with no plan can receive it, but not send messages until it
has one (a published invitation stays online). The page then goes to the new
owner's row, for the plan and the handover message.

**Setting an account up for a customer:** create it with their number, open it
with **Entrar como cliente** and build the invitation. When it's ready, send them the
**mensagem de entrega**; they log in with their phone and carry on. Nothing is sent to them
before that.

(Until Meta approved `vitana_codigo`, `/admin` also had an `ADMIN_SECRET`
sign-in form and handed customers their login codes by hand. Both are gone:
customers get their codes by WhatsApp.)

## Plans and prices

Each customer pays once per event: online, through Zenofy, which gives them the
plan by itself (below), or straight to us (M-Pesa, e-Mola or transfer), and we
give their account the plan in `/admin`.

- **Planos** (`/admin/planos`, from the button at the top of `/admin`): the price plans, in the order the
  landing page shows them (the arrows move one up or down). Each has a name,
  who it's for, a price in meticais (one price, a range such as 1 500 – 2 500,
  or "a partir de" 12 000+), what it includes (one item per line), and its
  limits: the type of event (weddings only, birthdays only, or any), people per
  invitation (each guest counts as their party size; blank = no limit) and
  invitations per account (blank = no limit). "Em destaque" marks it "O mais
  escolhido"; "Mostrar na página inicial" off hides it from the landing page
  but keeps it for customers who have it. A plan someone has can't be deleted.
- **A customer's plan**: the "Plano" picker in their row (saved with **Guardar plano**), "Sem plano" to take it
  away. Its date shows beside it.
- **Without a plan** a customer can sign up, build their invitation and add
  guests, but can't publish it (the wizard creates it as a draft) or send
  WhatsApp messages, and no automatic message goes to their guests. Their
  dashboard says so, with a link to the prices and to us (`SALES_WHATSAPP`/
  `SALES_EMAIL`).
- **With a plan**, its limits refuse a new invitation of another type or past
  its number, publishing an invitation of another type, and guests (added,
  imported or made bigger) past its people per invitation, each with a message
  naming the plan. A limit lowered later undoes nothing: an invitation already
  over it can still shrink, and taking a plan away unpublishes nothing.
- **The landing page** shows the plans marked to show, read when the page
  loads (`#precos`). The brand-only site (`marketing`) has no database, so no
  prices.
- **The first time** the shared app starts with this, it creates the first price
  list (`DEFAULT_PLANS` in `src/lib/plans.ts`), to change in `/admin`, and a
  hidden "Fundador" plan with no limits for every customer who already had an
  invitation, so nobody already sending is stopped. Move them to another plan
  whenever you like.

The checks are in `src/lib/plan-limits.ts`; plans exist only on the shared
app, so a couple's own instance is never limited.

## Paying online (Zenofy)

With Zenofy set up, a customer without a plan chooses one at
`/dashboard/plano` (linked from the "Ainda sem plano" notice), pays on
Zenofy's page (M-Pesa, e-Mola, card: whichever the product has on), and the plan
is active as soon as Zenofy confirms.

**Setting it up**, in Zenofy's dashboard (`app.zenofy.io`):
1. Create a product of type **API payment gateway**, main currency **MZN**, with
   the payment methods to accept. Webhook URL:
   `https://vitana.rsvp/api/payments/zenofy/webhook`. Webhook secret: a random one
   (`openssl rand -hex 32`); it's optional there but required here.
2. Settings → **Checkout API key**: generate it (it's shown once).
3. In Coolify, set `ZENOFY_API_KEY`, `ZENOFY_PRODUCT_ID` and
   `ZENOFY_WEBHOOK_SECRET` and redeploy. Missing any of them, online payment is
   off and everything works as before.
4. Pay for a cheap plan once yourself before telling customers: Zenofy
   documents no test mode.

**How it behaves**
- Only plans on show with **one price** can be paid online. A range (1 500 – 2 500)
  or "a partir de" (12 000+) shows a button to talk to us instead.
- A plan that doesn't serve what they've built (another type of event, more
  invitations or people than it allows) says why instead of taking the money.
- Only an account **without a plan** pays online; changing plans is with us.
- The customer's full name, email and phone go to Zenofy, which requires them. An
  account missing its full name or email is asked to complete it first.
- Each payment shows under **Plano** in the customer's row in `/admin`. Two need
  you: "Pago com outro valor ou moeda", and "Pago, mas não mudou o plano que já
  tinha" (they had one by the time they paid).
- A refund or chargeback in Zenofy takes back the plan that payment gave, unless
  you've set another since. It unpublishes nothing.

Zenofy keeps 15% of each sale (its site, December 2026).

## Creating a customer from a script (optional)

Customers sign up themselves, and `/admin` creates one for them. From a script:

```bash
curl -X POST https://vitana.rsvp/api/admin/customers \
  -H "Authorization: Bearer $ADMIN_SECRET" \
  -H "content-type: application/json" \
  -d '{"handle":"ayla","phone":"84 111 1111","name":"Maria","email":"maria@example.com"}'
```

- `handle`: lowercase letters, numbers and hyphens, 2–40 characters. Names the app uses (`dashboard`, `login`, `demo…` and so on) are refused.
- `phone`: a Mozambican number; it's their login, by WhatsApp code.
- `name` and `email`: optional.

A handle or phone that already has an account gets a 409.

## Retention

The terms (`/terms`, section 7) promise it, and the app does it
(`src/lib/retention.ts`, `src/lib/retention-server.ts`):

- **Six months after its event, an invitation is deleted**, as if its owner had
  deleted it: its files (only those in the owner's folder), then the row, with
  its guests, tables, mural messages and sent messages. An invitation without
  an event date is kept. The account itself stays until the customer asks.
- **The owner is told first.** During the last 30 days the invitation's
  dashboard shows the date and a link to export the guest list
  (`RetentionNotice`, fed by `GET /api/invitations/[id]/retention`).
- **Nobody is caught out by the launch.** The first time anything asks, the
  date retention started is stored (`PlatformConfig` `retention.startedAt`),
  and nothing is deleted sooner than 30 days after it, however old its event.
- **It runs on a schedule:** `POST /api/cron/retention` with
  `Authorization: Bearer $CRON_SECRET`, once a day (a Coolify scheduled task,
  like the other crons). Without it nothing is deleted, and the terms are not
  kept: schedule it with the others. It answers `{ deleted, failed }`;
  a failure is logged and tried again the next day.
- **The shared app only.** On a couple's own instance (`couple` mode) the cron
  does nothing and no notice shows.

## Safety

- **Every API route is checked against other customers.** `src/app/api/cross-account.test.ts` runs every route as customer B with customer A's ids. Each must refuse, or answer with nothing of A's, and must write nothing. A route added later is picked up automatically.
- **Links can't be borrowed.** A guest link opens only under its owner's real handle. Two-part links don't open on the shared app.
- **Files stay with their owner.** Deleting an invitation deletes only files in its owner's own folder.

## Not built yet

These are steps of `docs/PLAN-self-service.md`:
- a login code by email when WhatsApp fails;
- payments in the app (Zenofy); today a customer pays us and we give the plan in `/admin`;
- per-customer send limits;
- moving existing couples' instances in.
