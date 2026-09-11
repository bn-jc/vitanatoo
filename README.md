# Vitana.rsvp

A self-serve SaaS for creating and managing digital wedding invitations,
built for the Mozambican market: phone-number signup, mobile-money
payments (M-Pesa / e-Mola / mKesh), WhatsApp-first guest communication,
and a public invitation page couples can share as a link.

For how the product actually works and how the codebase is organized,
see:
- **[`SPECIFICATION.md`](./SPECIFICATION.md)** — technical spec: data
  model, auth, payments, guest/broadcast system, known architectural
  debt.
- **[`AGENTS.md`](./AGENTS.md)** — operating rules and conventions for
  anyone (human or AI) making changes to this codebase.

## Tech Stack

Next.js 16 (App Router) · React 19 · TypeScript · Prisma 7 (SQLite in
dev, PostgreSQL in production) · JWT sessions (`jose`) · Bitlab SMS ·
Plunk email · Cloudflare R2 storage · Docker / Coolify deployment.

No CSS framework runtime is actually used (see `AGENTS.md`) — styling is
inline `style={{}}` plus a handful of utility classes in
`src/app/globals.css`.

## Getting Started

**Prerequisites:** Node.js 22.

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy the environment template and fill in real values (SMS/email/
   storage keys can be left blank for local dev — see `.env.example` for
   what each one does and what happens if it's unset):
   ```bash
   cp .env.example .env
   ```
3. Generate the Prisma client and create the local SQLite database:
   ```bash
   npx prisma generate
   npx prisma db push
   ```
4. Start the dev server:
   ```bash
   npm run dev
   ```
   **On Windows x64**, Turbopack (the `next dev` default) has no native
   bindings for this platform and fails outright rather than falling
   back cleanly — use the webpack dev server instead:
   ```bash
   npm run dev -- --webpack
   ```
5. Open [http://localhost:3000](http://localhost:3000).

Set `ADMIN_PHONE` in `.env` before first run to auto-seed an admin user
with that phone number. Alternatively, `npm run promote-admin` promotes
(or creates) a specific hardcoded phone number defined directly inside
`scripts/promote-admin.js` — edit that file's `adminPhone` constant
before running it if you need a different number; it does not take a
CLI argument.

If `better-sqlite3`'s native binary doesn't match your Node/platform
after an install, rebuild it:
```bash
npm run rebuild
```

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server (Turbopack — use `-- --webpack` on Windows x64) |
| `npm run dev:mobile` | Dev server bound to `0.0.0.0`, for testing from a phone on the same network |
| `npm run build` | Production build (`next build --webpack` — webpack baked into the script) |
| `npm start` | Run a production build |
| `npm run lint` | ESLint |
| `npm run promote-admin` | Promote/create the admin user hardcoded in `scripts/promote-admin.js` |
| `npm run rebuild` | Rebuild the native `better-sqlite3` binary |

There is no automated test suite (`npx tsc --noEmit` + `npm run lint` +
manual testing is the current verification loop — see `AGENTS.md`).

## Deployment

Docker multi-stage build (`Dockerfile`), designed for Coolify but works
with any Docker/Docker-Compose host. The build stage switches
`prisma/schema.prisma`'s datasource from SQLite to PostgreSQL before
`prisma generate`, so the same schema serves both local dev and
production. `start.sh` pushes the schema to the database
(`prisma db push --accept-data-loss`, retrying until the DB is reachable)
before starting the server. Required environment variables are documented
in `.env.example`. Health check: `GET /api/health`.
