---
target: marketing landing page
total_score: 27
max_score: 36
na_heuristics: 7
p0_count: 0
p1_count: 2
target_identity: "file:/home/user/vitanatoo/src/components/marketing/MarketingLanding.tsx"
target_fingerprint: "sha256:4690ec1cd07db9668b7174b25130ebd8ea35018a321cf87486421bb08bc5f0f2"
target_path: /home/user/vitanatoo/src/components/marketing/MarketingLanding.tsx
timestamp: 2026-12-20T15-13-18Z
slug: src-components-marketing-marketinglanding-tsx
---
Method: dual-agent (A: design review · B: detector + browser)

## Design Health Score: 27/36 (7 n/a: one-page landing, no expert paths). Band: good.
1 Status 3 (bubble clickability unsignalled) · 2 Real world 4 · 3 Control 3 (main CTA = sales chat) · 4 Consistency 3 (nav CTA has no lift; Marfim olive in mocks beside crimson) · 5 Error prevention 3 · 6 Recognition 3 (price never asked in FAQ) · 7 n/a · 8 Minimalist 3 (features ~3 screens) · 9 Error recovery 2 (photo mock no fallback, FeatureJourney.tsx:169) · 10 Help 3

## Specificity: authored (hero = real inviteTemplate() WhatsApp message; mocks = real screens). Skeleton around it is stock SaaS (zigzag rows, icon grid, FAQ, "Prontos para…?"). Detector: 0 findings (CLI + overlay at 1440/390). Contrast 0 fails, no overflow.

## Priority issues
- [P1] No hard fact/price anywhere; Persuade page asks for a sales chat blind. Fix: one fact under hero sub (MarketingLanding.tsx:108-110) + "Quanto custa?" FAQ in landingCopy().
- [P1] Features section 2773px at 1440 (3.1 screens), 4330px at 390 (5.1). ~16 feature claims. Fix: trim bullets, drop/trim "E ainda", split dashboard row into its own section.
- [P2] Unequal content edges: nav logo x=120 vs hero x=152; nav CTA ends 1320 vs mock 1214; 768: 16 vs 74. Hero has own maxWidth/padding (MarketingLanding.tsx:101). Fix: one container.
- [P2] Photo mock loads from remote R2 with no fallback (FeatureJourney.tsx:169) -> broken-image glyph inside a "real screen". Fix: local asset or background + onError.
- [P2] Mobile: first screen all text (mock at y≈690); hero buttons unequal widths (259/209); nav CTA + StickyContactBar duplicate once scrolled. Fix: full-width buttons ≤480, hide nav CTA while bar shows.
- [P3] Headings describe, not name ("Tudo o que…" x2, "Prontos para…?").

## Personas
Jordan: no price; birthday visitor sees only a wedding hero. Riley: broken mock on CDN failure; FAQ example URL takes APP_URL host verbatim (showed localhost:3000); inert-looking stepper. Casey: 7434px page, ~9 screens, duplicate CTAs, sticky bar overlaps.

## Minor
Tap targets <44px: theme toggle 36x36, nav CTA 37 tall, footer link 42 tall. Radius 9999 vs 999. h3 25.6 vs h2 28 at 390. Theme toggle + CTA in one pill reads as segmented control. Closing steps list alignment.
