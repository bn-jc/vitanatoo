# Plan: make the invitation the fastest in Mozambique

Goal: a guest who taps their link in WhatsApp sees their invitation before
they'd see any competitor's — on an ordinary phone on mobile data, not just
on Wi-Fi.

## Where we are (measured 7 Oct 2026)

Phone-sized Chromium, throttled to a slow-4G profile (1.6 Mbit/s down,
150 ms latency), first visit, measured against the live sites:

| Invitation | Largest content painted (LCP) | Downloaded before the guest taps "open" |
|---|---|---|
| Lirandzo (`lirandzo.com/esmeralda`) | **1.9 s** | 0.4 MB |
| mCasei (`wedding.mcasei.co.mz/convite/…`) | 11.2 s | 2.7 MB |
| **Vitana** (`vitana.rsvp/demo`) | **13.8 s** | 2.3 MB |

Target: **LCP under 1.5 s and under 300 KB before the tap** on the same
profile, which puts Vitana ahead of Lirandzo, the fastest today.

Where Vitana's 2.3 MB and 13.8 s go:

| What | Size | Why it hurts |
|---|---|---|
| Cover photo (`demo-splash.jpg`) | 874 KB | The LCP element, yet it's drawn **blurred at 35% opacity** behind the splash (`Splash.tsx`) |
| Bride + groom photos | 675 KB | Hidden behind the splash, but loaded eagerly, competing with the cover (`InviteHero.tsx`) |
| `favicon.ico` | 109 KB | Bigger than all of our CSS and fonts together |
| `transparenttextures.com` paper texture | 100 KB | A third-party host: extra DNS + TLS on the critical path (`vitana` template) |
| JavaScript | 357 KB | The whole invite is one client component importing every section, plus framer-motion and PostHog |
| Fonts | 70 KB | Pulled via `@import` from Google Fonts in `globals.css`: HTML → our CSS → Google CSS → font file, all render-blocking, on every page (dashboard too) |
| HTML response | 16 KB | Small, but **1.2–2.3 s to first byte**. Even `robots.txt` takes 1.7–2.1 s, so most of that is the origin, not React |

Other findings:

- Images are served from the `pub-….r2.dev` URL, which sends no
  `Cache-Control`. Cloudflare documents `r2.dev` as rate-limited and not for
  production; it gets none of the zone's caching.
- Uploads made through the dashboard are compressed in the browser
  (`compressImage()`, 1200 px, quality 0.8) but keep their type: a PNG stays
  a PNG. There's one size for every screen, and no WebP/AVIF.
- Every page is `no-store` (`force-dynamic` in the root layout), including
  the marketing site and demos, which are identical for everyone. Cloudflare
  reports `cf-cache-status: DYNAMIC`, so every visit goes back to the origin.
- The guest page runs its queries one after the other (invitation →
  session → guest) and **awaits** the `openedCount` write before sending
  HTML. WhatsApp's link-preview crawler also renders the page, so it likely
  counts as an "open" too.
- The page shared in WhatsApp uses the full cover photo as `og:image`.
  WhatsApp tends to drop preview images that are too large (roughly over
  300 KB), so the guest's chat may show no picture at all.

## The plan

Six phases, ordered by gain per effort. Each phase is its own PR, verified
with the measuring script (Phase 6) before and after.

### Phase 1: images (≈ −1.9 MB, the largest win)

1. **Image route `/img/[...key]?w=`**: a route handler that fetches an
   original from our own bucket and returns it resized with `sharp` (already
   in `node_modules` via Next) as AVIF/WebP with a JPEG fallback (by
   `Accept`), with `Cache-Control: public, max-age=31536000, immutable`.
   Cloudflare caches each variant after the first request, so the origin
   resizes each photo once.
   - Widths from a fixed list only (e.g. 64, 480, 960, 1600) so nobody can
     fill the cache with arbitrary sizes.
   - Accepts only keys under this instance's `S3_PUBLIC_URL` (read at
     runtime; nothing baked at build, per §1a). Works the same for demo
     photos.
   - Needs no database, so it also runs in marketing mode.
   - Covers every existing upload without a migration. Uploads keep
     storing the original.
   - We don't use `next/image` because its `remotePatterns` are fixed at
     build time and each couple's bucket host is only known at runtime.
2. **A helper `inviteImage(url, width)`** that builds those URLs, used by
   the splash, hero, story, gallery and lightbox, with `srcset`/`sizes` so a
   phone gets 480–960 px and only a desktop lightbox gets 1600.
3. **Splash background at 64 px.** It's blurred and at 35% opacity, so a
   64 px-wide version stretched to fill looks the same. Inline it in the
   HTML as a data URI (≈1–2 KB): the cover shows at first paint with no
   request at all.
4. **Nothing hidden competes with what's visible.** Photos behind the
   splash (hero, bride, groom) get `loading="lazy"`, and preload once the
   guest taps "open". Whatever is the first real image after opening gets
   `fetchpriority="high"`.
5. **Serve the bucket from a custom domain** (e.g. `media.vitana.rsvp`) in
   place of `r2.dev`, and set `CacheControl: public, max-age=31536000,
   immutable` on `PutObject` (keys are random, so a key never changes
   content). One-off: copy the header onto existing objects.
6. **Self-host the paper texture** (the same PNG file, so the `vitana`
   template looks identical, as AGENTS.md §6 requires).
7. **Shrink `favicon.ico`** to the 16/32/48 px sizes (≈5–15 KB), plus an
   SVG/PNG `icon` for modern browsers. Same artwork.
8. **WhatsApp preview image**: point `og:image` for guest links at
   `/img/…?w=1200` cropped to 1200×630, as JPEG under 300 KB, so the link
   preview reliably shows the photo.

### Phase 2: fonts (no more render-blocking chain)

1. Move Outfit, Playfair Display, Great Vibes, Alex Brush and Caveat to
   **`next/font/local`** with woff2 files (the fonts aren't per-instance,
   so build-time is fine). We get automatic `preload`, `font-display: swap`
   and size-adjusted fallbacks, so text doesn't jump when the font arrives.
2. Ship **only the weights actually used**. Today `globals.css` asks for 7
   Outfit weights and 5 Playfair styles everywhere.
3. Load the script fonts (Alex Brush, Great Vibes, Caveat) only on the
   invite and only when used. This keeps the behaviour of the current
   `<link>` in `InviteClient.tsx`, without the Google round-trip.
4. Drop the `@import url('https://fonts.googleapis.com/…')` from
   `globals.css`. Same families, same look; this is just delivery.

### Phase 3: JavaScript (load what's on screen, then the rest)

1. Run `@next/bundle-analyzer` on the invite route to get the real split
   before changing anything.
2. **Load only the splash style in use.** Today all five covers (`Clean`,
   `Seal`, `Gatefold`, `Envelope`, `Hero`) are bundled. Use `next/dynamic`
   per `splashStyle`.
3. **Sections below the fold load after the tap**: Guestbook, Registry,
   Seating, GalleryLightbox, MusicPlayer, ScrollytellingCouple and
   SpecialEffects via `next/dynamic`, prefetched while the guest looks at
   the splash. They're not visible until the guest opens the invite anyway.
4. **framer-motion**: switch to `LazyMotion` + `m` (≈5 KB in place of
   ≈35 KB) and load features after first paint. Animations stay identical.
5. **PostHog after load**: call `initPostHog()` in `requestIdleCallback`
   (or after the first interaction) so analytics never delays the first
   paint.
6. Cloudflare injects two scripts of its own (`cdn-cgi/challenge-platform`
   JS detections and the Web Analytics beacon). Decide whether we need them
   on guest links; turning them off is a zone setting, not code.

### Phase 4: server response (TTFB 1.2–2.3 s → under 300 ms)

1. **Find out why `robots.txt` takes 1.7 s first.** Time the origin
   directly, bypassing Cloudflare, from the server (`curl` to the
   container), then through Coolify's proxy, then through Cloudflare. Check
   where the server sits relative to Cloudflare's edges, its CPU/RAM under
   the couple containers, and whether Cloudflare → origin keeps connections
   alive. This is a hosting task; no code change may be needed.
2. **Cache the pages that are the same for everyone at the edge.** In
   marketing mode, `/`, `/demos`, `/demo*`, `/templates` and `/terms`
   depend only on the container's runtime env, so they can be cached:
   `Cache-Control: public, s-maxage=300, stale-while-revalidate=86400`
   (set in `src/proxy.ts`), plus a Cloudflare Cache Rule for HTML on the
   brand site. `force-dynamic` stays; it's about build time vs runtime,
   not about per-request content.
3. **Guest page: stop waiting.**
   - Run the invitation lookup and `getSession()` in parallel.
   - Move the `openedCount` increment into `after()`, the pattern already
     used in `src/app/api/guests/[id]/route.ts`, so the HTML doesn't wait
     on a database write.
   - Skip the increment for link-preview crawlers (WhatsApp, Facebook,
     Telegram user agents), which makes "opened" honest too.
4. Guest pages stay uncached at the edge. They're personal and change with
   each RSVP; with Phase 4.1 and 4.3 they don't need caching.

### Phase 5: feel instant

1. The splash's blurred cover (Phase 1.3), the couple's names and the date
   are all in the first HTML, with fallback fonts already sized like the
   real ones (Phase 2.1). The first paint is the finished splash, not a
   spinner.
2. `<link rel="preconnect">` to the media domain, so photos start the
   moment the guest taps "open".
3. Only if Phases 1–4 aren't enough: a small service worker that keeps the
   invite's own assets for a guest's return visits (the RSVP, the table
   reveal, the day itself).

### Phase 6: keep it fast

1. **`scripts/perf.mjs`**: the Playwright script used for the numbers
   above (slow-4G profile, LCP, bytes before the tap, largest files). Run it
   against production and the competitors before and after each phase.
2. **A budget test in `npm run test:e2e`**, against the local server:
   - an invitation transfers under 300 KB before "open" is tapped;
   - no single image is over 200 KB;
   - no request goes to a third-party font or texture host.
   It fails the PR that brings the weight back.
3. **Screenshot comparison of every demo before/after Phases 1–3.** These
   changes must not alter how any template looks (AGENTS.md §6). Only the
   bytes change.

## Expected result

Estimates, to be confirmed with Phase 6.1 after each phase:

| After | Before the tap | LCP on slow 4G |
|---|---|---|
| Today | 2.3 MB | 13.8 s |
| Phase 1 (images) | ≈ 0.45 MB | ≈ 3.5 s |
| + Phase 2 (fonts) + Phase 3 (JS) | ≈ 0.25 MB | ≈ 2.5 s (now limited by TTFB) |
| + Phase 4 (server) | ≈ 0.25 MB | **≈ 1.2 s**, ahead of Lirandzo's 1.9 s |

Phase 1 alone takes Vitana from slowest to second; Phase 4 is what takes it
from second to first.

## Constraints

- **No template may change its look** (§6). Fonts, texture and favicon keep
  the same files and families; images keep their crop. Verified by Phase
  6.3.
- **Nothing per-instance at build time** (§1a). The image route reads
  `S3_PUBLIC_URL` at runtime; `next/font` is fine because fonts are the
  same for every couple.
- **Marketing mode has no database.** The image route and edge caching
  don't need one.
- `npx tsc --noEmit`, `npm run lint`, `npm run test` and `npm run test:e2e`
  pass on every phase's PR.
