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
| `SALES_WHATSAPP` / `SALES_EMAIL` | where the brand pages' contact links go (a demo's "Usar Este Modelo" goes to `/criar-convite` instead); a blank number uses `VITANA_WHATSAPP` (`src/lib/instance-mode.ts`) |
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

- **`vitana.rsvp/criar-convite`** (every "Criar o meu convite"): the names and the
  date, then the template, with the real invitation to open. Nothing is saved on
  the server: "Guardar o convite" keeps it in their browser for a week and
  goes on to the account, which saves it by itself. Someone logged in goes to
  their dashboard instead.
- **`vitana.rsvp/criar-conta`** (the last step, or straight from "Entrar"):
  1. **Details:** name, phone (Mozambican), email and their address
     `vitana.rsvp/<name>`. The address is checked as they type, and taken ones
     get free suggestions. A phone that already has an account says "Entrar".
  2. **Confirm the number:** the code arrives by WhatsApp. Typing it creates the
     account, logs them in and saves the invitation they made (or opens
     "create your invitation", with none).

  What they typed (never the code) is kept in their browser for an hour
  (`src/lib/signup-draft.ts`), so leaving to read the code doesn't lose it: they
  come back to the code step while the code is valid, else to the form filled
  in. Both steps have "Precisa de ajuda? Fale connosco", to our WhatsApp.

  A demo's "Usar Este Modelo" and a template chosen on `/templates` start
  `/criar-convite` with that template already chosen.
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
email or invitation, or show only those on the **Plano Grátis** or **Por publicar** (with
invitations, none published), **Outro dia por pagar** (they added another
day, still to come, that has no plan; their row is marked too), or one plan's customers. **Ordenar por** puts the
newest first, the next event first (every row shows it), or goes by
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
guests, published or draft) with **Ver convite** (the preview) and **Entrar
no painel**, which opens that invitation's dashboard as the customer: you can
edit anything they can, and what you change is saved on their invitation. A
yellow banner shows whose account you are in, with **Voltar à administração**
to go back. It ends by itself after 8 hours, and at once if your number is
taken off `ADMIN_PHONES`. Each time, the server log notes which admin opened
which customer.

**Nothing changes by a stray tap:** an open customer only shows the account.
What changes it (numbers, address, a plan already given, moving an invitation)
appears after **Alterar conta**, and goes again with **Concluir** or when the
row closes. Only one customer can be in it at a time, and whose account it is stays
at the top of the screen. Closing with something typed and not saved asks first. Only **Dar plano**, for an event without one, is always there. Every
change then asks first, showing what it is now and what it will be, and the
confirmation starts on **Cancelar**. The plans, their order and the payment numbers
work the same way in `/admin/planos`.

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
its mural with the old owner's other invitations. A plan that was
paid for goes with it; a free one ("Fundador") doesn't, and unless the new
account's own plan covers it, the invitation is left without one, said as soon as the
customer is picked. It then can't send messages until you give it one (a published
invitation stays online). The page then goes to the new
owner's row, for the plan and the handover message.

**Setting an account up for a customer:** create it with their number, open it
with **Entrar como cliente** and build the invitation. When it's ready, send them the
**mensagem de entrega**; they log in with their phone and carry on. Nothing is sent to them
before that.

**Integrações** (`/admin/integracoes`, from the button at the top of `/admin`) says whether
WhatsApp, storage and email work, and what went wrong. Customers don't see it.

(Until Meta approved `vitana_codigo`, `/admin` also had an `ADMIN_SECRET`
sign-in form and handed customers their login codes by hand. Both are gone:
customers get their codes by WhatsApp.)

## Plans and prices

Each customer pays once per event, by M-Pesa, e-Mola or transfer, and we give
that event the plan it was paid for in `/admin`. Nothing is charged in the
app itself.

- **Planos** (`/admin/planos`, from the button at the top of `/admin`): the price plans, those on sale first and the hidden ones folded under them, in the order the
  landing page shows them (**Mudar ordem** shows arrows to move them; it's live once you press **Guardar ordem**). Each has a name,
  who it's for, a price in meticais (one price, a range such as 1 500 – 2 500,
  or "a partir de" 12 000+), what it includes (one item per line), and its
  limits: the type of event (weddings only, birthdays only, or any), people per
  invitation (each guest counts as their party size; blank = no limit) and
  invitations per account (only for a plan an account has itself, below; blank
  = no limit). "Em destaque" marks it
  "Recomendado"; "Mostrar na página inicial" off hides it from the landing page
  but keeps it for the events that have it. A saved
  change shows on the landing page, and to the events that have the plan, at once,
  so it's confirmed first. **Apagar este plano** is inside **Editar**; a plan in use can't be deleted.
- **An event's plan**: under each invitation in the customer's row, **Dar plano**
  or, with **Alterar conta** on, **Mudar plano**: the plan, and how many people more than the plan's were
  paid for. The line shows how many of its people are used. A plan too small for
  the guests already on the list is refused. "Grátis (sem plano pago)" takes it away.
- **Extra dates**: a lobolo or a Sunday of the same wedding is an invitation of
  its own, which the customer adds with **Adicionar outro dia** (Configurações ›
  Geral): it starts as a draft with the same look, texts and names, which can't
  be changed there. It's on the free plan until paid for, and its row says
  "outro dia de … por pagar". Once its extra date is paid, pick **Outra data de "…"** on it: it gets
  a copy of the main one's plan and extra people, counted separately. Only
  offered between invitations of the same couple (or birthday person), so an
  organiser's next wedding needs its own plan. Changing or taking away the main
  one's plan changes its other dates too; deleting the main one leaves them theirs.
- **An account's own plan** (**Plano da conta**, only on customers from before
  each event had its plan): still given to their new invitations until its
  number is used up. **Retirar da conta** ends that; their invitations keep theirs.
- **Where they pay**: **Dados de pagamento**, at the top of `/admin/planos`: an
  M-Pesa number (84/85), an e-Mola one (86/87), and the name each account is in, as
  shown to whoever sends. They only show until **Alterar dados**. Leave blank one you don't take. Customers see a change
  as soon as it's saved. Each change is emailed to the admin accounts' emails
  and `SALES_EMAIL`, when email (`SMTP_*`) is set up, since it decides where the
  money goes.
- **The free plan (Grátis)** is an event with no plan: up to 100 people
  (`FREE_GUEST_LIMIT`), one published event still to come per account, and it
  needs a date to be published. Its owner sends each invitation from their own
  WhatsApp (**Enviar** opens it with the text and link ready), guests answer on
  the invitation, and the answers show in the dashboard. Vitana sends nothing
  for it: no invitations, reminders, replies or thank-yous. It has no tables
  and no keepsake PDF. A draft may hold more people than 100; publishing it
  doesn't. The dashboard says so (`PlanNotice`), and opened shows the prices, our M-Pesa and
  e-Mola numbers to copy, and a button that opens WhatsApp with the message to send
  us the receipt with, saying whose account and which invitation it is. Check the money
  arrived, then give that invitation the plan. With no number set it only links to the
  prices and to us (`SALES_WHATSAPP`/`SALES_EMAIL`).
- **Names and date.** Once an invitation has been published its names can't be
  changed, so one plan serves one event; its date can move until the event,
  not after (`src/lib/event-locks.ts`). To correct a name for a customer, open
  their account with **Entrar como cliente**: there both can be changed.
- **Link.** Once published, an invitation's part of the link ("URL do Convite", in
  Avançado) can only be changed by us, in the customer's account: the links guests
  already have stop opening. This one applies to `oldTerms` invitations too.
- **Invitations from before the free plan** are marked `oldTerms` once, at the
  first start of that version (`migration.oldTerms`): they keep their tables,
  keepsake and six months, and their names and dates stay open.
- **With a plan**, its limits refuse publishing an invitation of another type,
  and guests (added, imported, made bigger or copied with an invitation) past
  its people, each with a message naming the plan. A copy of an invitation never
  brings the plan with it. A limit lowered later undoes nothing: an invitation already
  over it can still shrink, and taking a plan away unpublishes nothing.
- **The landing page** shows the free plan and then the plans marked to show, read when the page
  loads (`#precos`). Under each, worked out from its price and people
  (`planExtras()`), what half as many people more or another day cost: half its
  price each. Not on a plan with no people limit or no fixed price. What all of them include is listed once, above
  the cards. "Escolher …" leads to signing up with that plan named, and the customer's
  dashboard and receipt message name it after; it's active only once you give it in
  `/admin`. The brand-only site (`marketing`) has no database, so no
  prices.
- **An offer** (**Oferta** in `/admin/planos`, `src/lib/plan-offer.ts`) lowers the prices you
  choose between two days, both included, in Mozambique's time. It starts and ends by itself and the plans keep
  their own prices, so there's nothing to put back. While it runs, the landing page shows both prices, the
  last day and what the offer is for, the extras cost half the offer's price, and `/admin` shows it where
  you give the plan. It's for whoever pays by the last day, whenever the event is; nothing checks that, so
  look at the date on the receipt. One at a time, up to 31 days: set the next once this one is over. Kept in
  `PlatformConfig` (`plans.offer`).
- **The first time** the shared app starts with this, it creates a
  hidden "Fundador" plan with no limits for every customer who already had an
  invitation, so nobody already sending is stopped. Move them to another plan
  whenever you like.
- **When plans moved to events**, the first start of that version
  (`migration.planPerEvent`) gave every invitation its account's plan, removed
  nothing, and added Pequeno, Essencial and Completo (`EVENT_PLANS`).
- **When the landing page got the free plan**, the first start of that version
  (`migration.publicEventPlans`) showed those three there and hid every other
  plan. The hidden ones still work for the events that have them.
- **The launch prices**: the first start of that version (`migration.launchPrices`,
  `src/lib/price-list.ts`) set Pequeno to 500 MZN for 100 people, Essencial to
  1 000 for 200 and Completo to 2 000 for 400 (5 MZN a person), and removed the
  first price list's plans ("Aniversário", "Casamento Essencial"…), except any an
  event or account still has, which stays hidden. Change prices in `/admin` after
  that: it never runs again.

The checks are in `src/lib/plan-limits.ts`; plans exist only on the shared
app, so a couple's own instance is never limited.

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

The terms (`/terms`, section 8) promise it, and the app does it
(`src/lib/retention.ts`, `src/lib/retention-server.ts`):

- **Some time after its event, an invitation is deleted**: 2 weeks on the free
  plan, 2 months on a paid one, and 6 months for those from before the free
  plan (`oldTerms`). It goes as if its owner had
  deleted it: its files (only those in the owner's folder), then the row, with
  its guests, tables, mural messages and sent messages. An invitation without
  an event date is kept. The account itself stays until the customer asks.
- **The owner is told first.** They see the date when they publish, get an email
  3 days before (nothing is deleted until 3 days after that warning; without
  `SMTP_*` set up it's only logged), and from the event on, during the last 30 days, the invitation's
  dashboard shows the date and a link to export the guest list
  (`RetentionNotice`, fed by `GET /api/invitations/[id]/retention`).
- **Nobody is caught out by the launch.** The first time anything asks, the
  date retention started is stored (`PlatformConfig` `retention.startedAt`),
  and nothing is deleted sooner than 30 days after it, however old its event.
- **It runs on a schedule:** `POST /api/cron/retention` with
  `Authorization: Bearer $CRON_SECRET`, once a day (a Coolify scheduled task,
  like the other crons). Without it nothing is deleted, and the terms are not
  kept: schedule it with the others. It answers `{ warned, deleted, failed }`;
  a failure is logged and tried again the next day.
- **The shared app only.** On a couple's own instance (`couple` mode) the cron
  does nothing and no notice shows.

## Safety

- **Every API route is checked against other customers.** `src/app/api/cross-account.test.ts` runs every route as customer B with customer A's ids. Each must refuse, or answer with nothing of A's, and must write nothing. A route added later is picked up automatically.
- **Links can't be borrowed.** A guest link opens only under its owner's real handle. Two-part links don't open on the shared app.
- **Files stay with their owner.** Deleting an invitation deletes only files in its owner's own folder that no other invitation of theirs still shows (a copy shares its original's photos).

## Not built yet

These are steps of `docs/PLAN-self-service.md`:
- a login code by email when WhatsApp fails;
- payments in the app (Zenofy); today a customer pays us and we give the plan in `/admin`;
- per-customer send limits;
- moving existing couples' instances in.
