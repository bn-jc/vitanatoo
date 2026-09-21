# Vitana.rsvp

A single-tenant digital wedding invitation, self-hosted by one couple for
their own wedding: a public invitation page (`/invite/<id>`) guests open
without an account, and a private dashboard (`/dashboard`) the couple uses
to manage guests, tables, RSVPs, the guestbook, and mass messaging.

It was originally built as a multi-tenant SaaS and was later stripped down
to single-tenant — no signup flow, no payments, no admin panel. There is
exactly one login, created by the owner during installation (see below).

For how the product actually works and how the codebase is organized, see:
- **[`SPECIFICATION.md`](./SPECIFICATION.md)** — technical spec: data
  model, auth, guest/broadcast system, known architectural debt.
- **[`AGENTS.md`](./AGENTS.md)** — operating rules and conventions for
  anyone (human or AI) making changes to this codebase.

## Tech Stack

Next.js 16 (App Router) · React 19 · TypeScript · Prisma 7 (SQLite in
dev, PostgreSQL in production) · JWT sessions (`jose`) · Docker / Coolify
deployment.

Optional, owner-configured communication channels (work fine left unset —
see below): self-hosted Evolution API for WhatsApp, SMTP (`nodemailer`)
for password-reset email. Media storage is owner-configured too, but
*not* optional — any S3-compatible object storage works (Cloudflare R2,
MinIO, Backblaze B2, DigitalOcean Spaces, AWS S3 itself...), but uploads
need one configured to work at all.

No CSS framework runtime is actually used (see `AGENTS.md`) — styling is
inline `style={{}}` plus a handful of utility classes in
`src/app/globals.css`.

## Getting Started

**Prerequisites:** Node.js 22.

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy the environment template:
   ```bash
   cp .env.example .env
   ```
3. Set your own login in `.env` — there is no signup page, so this is how
   you create your account (see [Creating your account](#creating-your-account) below):
   ```bash
   OWNER_PHONE="841234567"
   OWNER_PASSWORD="choose-a-real-password"
   ```
4. Generate the Prisma client and create the local SQLite database:
   ```bash
   npx prisma generate
   npx prisma db push
   ```
5. Start the dev server:
   ```bash
   npm run dev
   ```
   **On Windows x64**, Turbopack (the `next dev` default) has no native
   bindings for this platform and fails outright rather than falling
   back cleanly — use the webpack dev server instead:
   ```bash
   npm run dev -- --webpack
   ```
6. Open [http://localhost:3000](http://localhost:3000) and log in with
   the phone/password from step 3.

If `better-sqlite3`'s native binary doesn't match your Node/platform
after an install, rebuild it:
```bash
npm run rebuild
```

### Creating your account

There's no signup page — `OWNER_PHONE` / `OWNER_PASSWORD` (plus optional
`OWNER_NAME` / `OWNER_EMAIL`) in `.env` create your login the first time
the app boots against an empty database. This only ever runs once: as
soon as one user exists, these env vars are ignored, so they won't
overwrite a password you change later from the app itself. You can leave
them in `.env` afterward or remove them — either is fine.

If you ever need to reset your password directly (e.g. you never
configured email and forgot it), the app has no signup/admin UI to do
that from — edit the `User` row directly (`npx prisma studio`), or wipe
the database and let `OWNER_PHONE`/`OWNER_PASSWORD` re-bootstrap it.

### Communication channels (all optional)

The app works fully without any of these configured — you lose only the
specific feature each one enables. Set up only what you actually want:

| Channel | Env vars | What it enables | Without it |
|---|---|---|---|
| **WhatsApp** (guest messaging) | `EVOLUTION_API_URL`, `EVOLUTION_API_KEY`, `EVOLUTION_INSTANCE_NAME` | Sends guest WhatsApp messages (Broadcast tab, single-guest composer) server-side, from a number you control | Sending is a local no-op (logs instead of delivering); the Broadcast tab's CSV export still works as a manual alternative |
| **Email** (password reset) | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | Delivers the "forgot password" reset code to your own email address | No self-service password reset — you'd reset it directly in the database (see above) |

**WhatsApp setup**: stand up your own [Evolution API](https://doc.evolution-api.com)
instance (there's a Docker image), QR-pair the phone number you want the
wedding to send from inside its instance manager, then put that
instance's URL, API key, and instance name in `.env`.

**Email setup**: use any email account that offers SMTP — a Gmail
account with an [app password](https://support.google.com/accounts/answer/185833),
your domain's mail host, etc. No third-party email vendor is required or
baked into the code.

### Media storage (required)

Unlike the channels above, this one has no bypass — photo/media uploads
(gallery, hero image, etc.) simply fail without it configured. Any
S3-compatible object storage works: Cloudflare R2, self-hosted MinIO,
Backblaze B2, DigitalOcean Spaces, AWS S3 itself. Set
`S3_ENDPOINT`/`S3_BUCKET_NAME`/`S3_ACCESS_KEY_ID`/`S3_SECRET_ACCESS_KEY`/`S3_REGION`/`S3_PUBLIC_URL`
in `.env` to whichever provider's bucket you set up, and make sure the
bucket (or a CDN in front of it) is reachable at `S3_PUBLIC_URL`.

See `.env.example` for the full list with inline explanations.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server (Turbopack — use `-- --webpack` on Windows x64) |
| `npm run dev:mobile` | Dev server bound to `0.0.0.0`, for testing from a phone on the same network |
| `npm run build` | Production build (`next build --webpack` — webpack baked into the script) |
| `npm start` | Run a production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run test` | Run the Vitest suite once |
| `npm run test:watch` | Vitest in watch mode |
| `npm run coverage` | Vitest with coverage report |
| `npm run rebuild` | Rebuild the native `better-sqlite3` binary |

Verification loop for a change: `npm run typecheck && npm run lint && npm run test`,
plus manual testing in the browser for anything UI-facing (see `AGENTS.md`).

## Deployment

Docker multi-stage build (`Dockerfile`), designed for Coolify but works
with any Docker/Docker-Compose host. The build stage switches
`prisma/schema.prisma`'s datasource from SQLite to PostgreSQL before
`prisma generate`, so the same schema serves both local dev and
production. `start.sh` pushes the schema to the database
(`prisma db push --accept-data-loss`, retrying until the DB is reachable)
before starting the server. Required environment variables are documented
in `.env.example`. Health check: `GET /api/health`.

### Prebuilt image

`.github/workflows/docker-publish.yml` builds this `Dockerfile` and
publishes it to GitHub Container Registry whenever a `v*.*.*` tag is
pushed (or manually via workflow dispatch):

```
ghcr.io/bn-jc/vitanatoo:latest
ghcr.io/bn-jc/vitanatoo:<version>   # e.g. 1.2.0, 1.2
```

This is the image to hand to anyone deploying their own instance —
including in Coolify, where it's a **Docker Image** resource (pointing
straight at the tag above) rather than a **Docker Compose**/build
resource pointing at this repo. It needs no source checkout, only the
runtime environment variables from `.env.example`
(`DATABASE_URL`, `JWT_SECRET`, `OWNER_PHONE`/`OWNER_PASSWORD`, S3
credentials, and the optional WhatsApp/SMTP channels above) — the image
itself carries no secrets or per-deployment configuration baked in.

To cut a new release: `git tag v1.2.0 && git push origin v1.2.0`. The
package defaults to private on GHCR the first time it's published — flip
it to public once under the repo's **Packages** tab (or Package
settings → Change visibility) so `docker pull` works for self-hosting
customers without a registry login.
