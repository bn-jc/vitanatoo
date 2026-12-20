---
target: brand landing page
total_score: 23
max_score: 32
na_heuristics: 7,9
p0_count: 0
p1_count: 3
target_identity: "file:/home/user/vitanatoo/src/components/marketing/MarketingLanding.tsx"
target_fingerprint: "sha256:4690ec1cd07db9668b7174b25130ebd8ea35018a321cf87486421bb08bc5f0f2"
target_path: /home/user/vitanatoo/src/components/marketing/MarketingLanding.tsx
timestamp: 2026-12-20T20-36-45Z
slug: src-components-marketing-marketinglanding-tsx
---
Method: dual-agent (A: design review · B: detector + browser)
Target: brand landing page, src/components/marketing/MarketingLanding.tsx (marketing mode)
Score: 23/32 (7 Flexibility and 9 Error recovery n/a)

Priority issues:
- [P1] No hard fact anywhere: no price, turnaround or "who answers". FAQ covers privacy/coverage, not cost/effort/what to send.
- [P1] Birthdays promised three times, but no birthday demo exists in DEMO_INVITATIONS or on /demos.
- [P1] Fonts: globals.css:1 Google Fonts @import is absent from the served CSS (dev); zero font requests. Verify on a prod build.
- [P2] Middle of the page is one ~3,600px slab of --bg2 (features 2,773px plus FAQ, no seam); best photo buried.
- [P2] Phones: the nav's and the sticky bar's "Falar no WhatsApp" both on screen; CTA buttons not full width; mismatched heights (37 vs 53px).
- [P2] Unequal edges: hero at x=152 vs nav/sections at 120 (1440); 74 vs 16 (768).
- [P3] Polana demo dated 2026-12-19 (already past); FAQ example couple ana-e-joao vs Tomás & Helena everywhere else; 874 KiB splash shown at 338px (use .w800.webp).
