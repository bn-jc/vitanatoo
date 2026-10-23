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
| **WhatsApp via Meta** (guest messaging, official API) | `META_WHATSAPP_PHONE_NUMBER_ID`, `META_WHATSAPP_ACCESS_TOKEN`, `META_WHATSAPP_APP_SECRET`, `META_WHATSAPP_VERIFY_TOKEN` | Sends every guest WhatsApp as your approved Meta templates (see `.env.example`), with confirm/decline buttons answered through `/api/whatsapp/webhook`; takes precedence over Evolution | Falls back to Evolution below, if set |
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
| `npm run test:e2e` | Playwright: checks every page fits a phone screen (stop `npm run dev` first; one-time setup: `npx playwright install chromium`) |
| `npm run rebuild` | Rebuild the native `better-sqlite3` binary |

Verification loop for a change: `npm run typecheck && npm run lint && npm run test`,
plus manual testing in the browser for anything UI-facing (see `AGENTS.md`), and
`npm run test:e2e` for layout changes.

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
publishes it to GitHub Container Registry on every push to `main` (or
manually via workflow dispatch):

```
ghcr.io/bn-jc/vitanatoo:latest            # tip of main
ghcr.io/bn-jc/vitanatoo:sha-<commit>      # immutable, e.g. sha-1a2b3c4
```

Pushing a `v*.*.*` git tag also publishes `:<version>` tags (e.g. `1.2.0`,
`1.2`), for if/when versioned releases are cut — nothing requires them.

This is the image to hand to anyone deploying their own instance. It
needs no source checkout, only the runtime environment variables from
`.env.example` — the image itself carries no secrets or per-deployment
configuration baked in.

The package defaults to private on GHCR the first time it's published —
flip it to public once under the repo's **Packages** tab (or Package
settings → Change visibility) so `docker pull` works without a registry
login (or give Coolify a GHCR login with a `read:packages` token).

### Deploying with plain Docker

For anyone not using Coolify — a customer self-hosting on their own VPS,
for example. Two ways to run the prebuilt image, both without touching
this repo's source or `Dockerfile`:

**One container, your own existing Postgres:**
```bash
docker run -d \
  --name vitana-web \
  --restart unless-stopped \
  -p 3000:3000 \
  -e DATABASE_URL="postgresql://user:pass@your-db-host:5432/vitana" \
  -e JWT_SECRET="$(openssl rand -hex 32)" \
  -e OWNER_PHONE="841234567" \
  -e OWNER_PASSWORD="choose-a-real-password" \
  -e S3_ACCESS_KEY_ID="..." \
  -e S3_SECRET_ACCESS_KEY="..." \
  -e S3_ENDPOINT="https://<account-id>.r2.cloudflarestorage.com" \
  -e S3_BUCKET_NAME="vitana" \
  -e S3_REGION="auto" \
  -e S3_PUBLIC_URL="https://media.yourdomain.com" \
  ghcr.io/bn-jc/vitanatoo:latest
```

**Fully self-contained, with a bundled Postgres** — see
[`docker-compose.selfhost.yml`](./docker-compose.selfhost.yml) (bundles
Postgres with a persistent volume; media storage is still your own
S3-compatible bucket, per [Media storage](#media-storage-required) above):
```bash
cp .env.example .env
# fill in .env, plus POSTGRES_PASSWORD (see the file's own comments)
docker compose -f docker-compose.selfhost.yml up -d
```
Either way, open `http://<host>:3000` and log in with the
`OWNER_PHONE`/`OWNER_PASSWORD` you set.

### Deploying with Coolify

Two ways to run the prebuilt image in Coolify:

**Docker Image resource (recommended — no source checkout, fastest
deploys, what a self-hosting customer typically wants):**
1. New Resource → **Docker Image**.
2. Image: `ghcr.io/bn-jc/vitanatoo:latest` (or a pinned `sha-<commit>` tag).
3. Port: `3000`.
4. Add the environment variables from `.env.example` under the
   resource's Environment Variables tab.
5. Deploy. Coolify picks up the image's built-in
   `HEALTHCHECK` (`GET /api/health`) automatically.

**Docker Compose resource** (what this repo's own checked-in
[`docker-compose.yml`](./docker-compose.yml) is for — how our own
instances run):
1. New Resource → **Docker Compose**, pointing at this repo/branch.
2. Coolify detects `docker-compose.yml` and pulls
   `ghcr.io/bn-jc/vitanatoo:${IMAGE_TAG:-latest}` on deploy rather than
   building from source (this is also where the `coolify` external network
   the compose file references gets created automatically). Redeploying
   picks up the newest `main` build; set `IMAGE_TAG=sha-<commit>` on an
   instance to pin it. A deploy started right after a push may still get
   the previous image until the publish workflow finishes.
3. Set the same environment variables. They're all read at runtime
   (PostHog included, via `POSTHOG_KEY`/`POSTHOG_HOST`), so nothing needs
   to be passed as a build arg (see `.env.example`).
4. Set the resource's domain (e.g. `https://luyben.vitana.rsvp:3000`,
   where `:3000` is the container port Traefik forwards to, not a host
   port). The compose file deliberately publishes no host port and sets no
   `container_name`, so the marketing instance and every couple instance
   can run from it on the same server without clashing on port 3000.
