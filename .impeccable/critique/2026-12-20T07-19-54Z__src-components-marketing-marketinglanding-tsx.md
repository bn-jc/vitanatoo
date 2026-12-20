---
target: marketing landing page
total_score: 19
max_score: 32
na_heuristics: 7,10
p0_count: 0
p1_count: 3
target_identity: "file:/home/user/vitanatoo/src/components/marketing/MarketingLanding.tsx"
target_fingerprint: "sha256:4e0120a954ba9f236dc2ac0c3f7dc1149e3551c024a7b023407bc7e6634e3309"
target_path: /home/user/vitanatoo/src/components/marketing/MarketingLanding.tsx
timestamp: 2026-12-20T07-19-54Z
slug: src-components-marketing-marketinglanding-tsx
---
Method: dual-agent (A: design review · B: detector + browser + taste-skill consistency.mjs)
Target: brand landing page, src/components/marketing/MarketingLanding.tsx (INSTANCE_MODE=marketing). Mode: Persuade.

Heuristics: 1=2, 2=3, 3=3, 4=2, 5=2, 6=3, 7=n/a, 8=2, 9=2, 10=n/a -> 19/32 (59%, Acceptable)

Specificity: copy authored (PT-MZ, M-Pesa/e-Mola/mKesh, own WhatsApp number, multi-day weddings); design is the stock SaaS kit (eyebrow chip, gradient-text H1, mesh blobs, 8 icon-tile cards, 3 steps, FAQ, "Prontos para...?"). Detector: URL scan 42 findings @1280 (ai-color-palette violet, gradient-text, hero-eyebrow-chip, kicker-above-heading x4, icon-tile-stack x8, low-contrast, skipped-heading); source scan 0 (blind spot: styles live in globals.css). consistency.mjs: 125 FAIL / 16 WARN (scroll-reveal 29, reduced-motion 9, tilt 2, no-visual 8, loop-pause 2).

Priority issues:
[P1] Hero is a hand-built mood card, not the product; vanishes at <=768px. Fix: real demo invitation in a phone frame + the actual WhatsApp invite message with Confirmar/Recusar; show on mobile.
[P1] Generic SaaS system: violet --p2 gradient, .grad shimmer, mesh blobs, Reveal on every section, 6px lift + -4deg tilt on non-link cards, 8 radii. Fix: solid accent, drop Reveal/blobs/float/shimmer, 2px lift on links only, 3-step radius scale.
[P1] CTA fragility: no filled primary button exists unless SALES_* set; copy still says "falem connosco". No price signal, no sticky WhatsApp bar on mobile.
[P2] 8 equal feature cards bury the differentiator (WhatsApp = card 5). Fix: 3 journey chunks with visuals, rest in a compact list.
[P2] A11y: eyebrows/badge 2.9-3.1:1, "dos seus filhos" 1.1:1, inv-btn 3.6:1, no focus ring outside .dash-root, H1->H3 skip, nested <button> in <a>, float/shimmer ignore reduced motion, 36px theme toggle.

Minor: date "19 de Dezembro, 2026" is in the past + wrong PT format; "Buquê" BR spelling; Title Case headings; "Fale Connosco" singular vs vocês; ShieldCheck icon misused; Great Vibes loaded unused via render-blocking @import; bday card text cut off by wedding card; posthog+framer-motion weight.
