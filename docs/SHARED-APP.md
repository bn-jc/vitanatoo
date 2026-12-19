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
| `ADMIN_SECRET` | another random secret, only for creating customers |
| `CRON_SECRET` | for the scheduled reminders, table reveal, thank-you and reply queue |
| `S3_*` | storage for photos; every customer's go under `users/{id}/` |
| `META_WHATSAPP_PHONE_NUMBER_ID`, `META_WHATSAPP_ACCESS_TOKEN`, `META_WHATSAPP_APP_SECRET`, `META_WHATSAPP_VERIFY_TOKEN` | the Vitana WhatsApp number, shared by every customer |
| `SALES_WHATSAPP` / `SALES_EMAIL` | where the brand pages' "Quero este modelo" goes |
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

- **`vitana.rsvp/criar-conta`** (by direct address for now: the landing page has no "Criar convite" or "Entrar" until everything is set up; `selfService` on `MarketingLanding` turns them on):
  1. **Details:** name, phone (Mozambican), email and their address
     `vitana.rsvp/<name>`. The address is checked as they type, and taken ones
     get free suggestions. A phone that already has an account says "Entrar".
  2. **Confirm the number:** the code arrives by WhatsApp. Typing it creates the
     account, logs them in and opens "create your invitation".
- **`vitana.rsvp/login`**: phone, then the code by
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

Lists the customers (name, address, phone, email, number of invitations,
since when) and creates one ("Criar cliente": name, phone, optional email and
their address, checked as you type with suggestions). After creating one it
offers a ready message to send them: where to log in and where their
invitations live.

**Who can open it:**
- **Admin accounts:** the numbers in `ADMIN_PHONES` (comma-separated, e.g.
  `849902174`). Such an account logs in at `/login` like any customer and then
  opens `/admin`, no secret needed. A customer can't change their number,
  numbers are unique, and an account needs a code sent to its number, so only
  that phone's owner gets in. The number needs an account first: create it
  in `/admin` (with the secret, once).
- **The `ADMIN_SECRET`** (temporary, below).

**Login codes by hand (temporary):** each customer in the list has "Gerar
código de entrada". It makes a fresh code (the same 6 digits, valid 5
minutes, works once; a new one replaces the last) and shows it to you with a
ready message. The customer opens `/login`, types their number, taps **"Já
tenho um código"** and enters it. This is how customers log in until Meta
approves `vitana_codigo`; it goes with the temporary sign-in below.

**Temporary sign-in:** for now `/admin` asks for `ADMIN_SECRET` and keeps that
browser signed in for 12 hours (`src/lib/admin-auth.ts`; changing the secret
signs every admin out). It goes once Meta approves `vitana_codigo`: admins will
then log in like customers, by phone and WhatsApp code, with their numbers in
a setting. It exists only on the shared app, and is never indexed.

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

## Safety

- **Every API route is checked against other customers.** `src/app/api/cross-account.test.ts` runs every route as customer B with customer A's ids. Each must refuse, or answer with nothing of A's, and must write nothing. A route added later is picked up automatically.
- **Links can't be borrowed.** A guest link opens only under its owner's real handle. Two-part links don't open on the shared app.
- **Files stay with their owner.** Deleting an invitation deletes only files in its owner's own folder.

## Not built yet

These are steps of `docs/PLAN-self-service.md`:
- a login code by email when WhatsApp fails, and a second phone per account;
- payments (Zenofy);
- the `/admin` pages;
- per-customer send limits;
- retention (archive and delete);
- moving existing couples' instances in.
