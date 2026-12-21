---
target: landing page
total_score: 25
max_score: 32
na_heuristics: 7,10
p0_count: 0
p1_count: 2
target_identity: "file:/home/user/vitanatoo/src/components/marketing/MarketingLanding.tsx"
target_fingerprint: "sha256:6ab923f64780bd5cbd18338789197870ffdbce843450c6a7348c07427ddab8af"
target_path: /home/user/vitanatoo/src/components/marketing/MarketingLanding.tsx
timestamp: 2026-12-21T10-54-01Z
slug: src-components-marketing-marketinglanding-tsx
---
# Critique: brand landing page (MarketingLanding.tsx, marketing mode)

Method: dual-agent (A: design review · B: detector + browser)

## Heuristics: 25/32 (n/a: 7, 10)
1 Status 3 · 2 Real world 4 · 3 Control 3 · 4 Consistency 3 · 5 Error prevention 3 · 6 Recognition 3 · 7 n/a · 8 Aesthetic 3 · 9 Recovery 3 · 10 n/a

## Specificity
The content is authored for this product: the real vitana_convite_casamento text, guest-journey screen copies, M-Pesa and Maputo details. The frame around it is generic: centred serif titles, alternating rows, icon list, accordion FAQ, and headings that start "Tudo o que…". The first screen has no people. The detector found 0 issues on / (source scan and browser scan, 1440 and 390). /templates and /demos have 8 low-contrast lines from existing template colours (templates.ts, frozen by §6) and 4 false positives on the FloralCorners SVGs.

## Priority issues
- [P1] No price answer in marketing mode (PricingSection is null, no FAQ covers it). Command: clarify
- [P1] The first screen has no emotion, and on phones no product (the mock starts at y=691 at 390px). Command: layout/delight
- [P2] Hero edges are 152/1214 against nav and sections at 120/1320. The feature section is about 3 screens tall. Command: layout
- [P2] Generic headings, and the h1 never says "casamento". Command: clarify
- [P2] Thin trust: no couples, count or operator identity. Command: onboard/polish

## Minor
- The theme ignores prefers-color-scheme.
- Phone targets are 36–39px.
- The nav is 75% opaque, so text shows through behind it.
- The first FAQ answer is a raw URL that breaks mid-word.
- The hero mock's RSVP buttons look tappable but only open the demo.
- The FeatureJourney dashboard has the couple's names hardcoded.
- FloralCorners has no aria-hidden.
