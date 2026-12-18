# The shared app on vitana.rsvp

One deployment serves the brand site and every customer's invitations and
dashboard: `INSTANCE_MODE=platform`. Each customer has a **handle**, and every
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

Leave `OWNER_PHONE`/`OWNER_PASSWORD` unset: on the shared app, accounts are
created as below.

On Meta's side:
- The webhook is `https://vitana.rsvp/api/whatsapp/webhook`.
- Every template's **"Ver convite"** URL button must be `https://vitana.rsvp/{{1}}`. The app fills in `{handle}/{event}/{guest}`.
- The birthday templates to submit are in `docs/whatsapp-birthday-templates.md`.

## Creating a customer

There is no signup: we create each account, then give the customer their
phone number and password. They change the password in their profile.

```bash
curl -X POST https://vitana.rsvp/api/admin/customers \
  -H "Authorization: Bearer $ADMIN_SECRET" \
  -H "content-type: application/json" \
  -d '{"handle":"ayla","phone":"84 111 1111","password":"a-temporary-password","name":"Maria","email":"maria@example.com"}'
```

- `handle`: lowercase letters, numbers and hyphens, 2–40 characters. Names the app uses (`dashboard`, `login`, `demo…` and so on) are refused.
- `phone`: a Mozambican number; it's their login.
- `password`: at least 6 characters.
- `name` and `email`: optional. The email is used for password reset.

A handle or phone that already has an account gets a 409.

The customer then logs in at `https://vitana.rsvp/login`, creates their
invitation (wedding or birthday), adds guests and sends from Mensagens.

## Safety

- **Every API route is checked against other customers.** `src/app/api/cross-account.test.ts` runs every route as customer B with customer A's ids. Each must refuse, or answer with nothing of A's, and must write nothing. A route added later is picked up automatically.
- **Links can't be borrowed.** A guest link opens only under its owner's real handle. Two-part links don't open on the shared app.
- **Files stay with their owner.** Deleting an invitation deletes only files in its owner's own folder.

## Not built yet

These are steps of `docs/PLAN-self-service.md`:
- signup and login by WhatsApp code;
- payments (Zenofy);
- the `/admin` pages;
- per-customer send limits;
- retention (archive and delete);
- moving existing couples' instances in.
