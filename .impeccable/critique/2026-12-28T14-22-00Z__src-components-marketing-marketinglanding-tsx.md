---
target: live landing page, prices and sign-up
total_score: 22
max_score: 32
na_heuristics: 7,9
p0_count: 0
p1_count: 3
target_identity: "file:/home/user/vitanatoo/src/components/marketing/MarketingLanding.tsx"
target_fingerprint: "sha256:7f614784128a3c4ab7ecadbed5b375fd4ac644da36ec7a55a3da99dc835c65e3"
target_path: /home/user/vitanatoo/src/components/marketing/MarketingLanding.tsx
timestamp: 2026-12-28T14-22-00Z
slug: src-components-marketing-marketinglanding-tsx
---
DEGRADED: single-context (no subagents used). Reviewed live vitana.rsvp at 375 and 1440, plus /criar-conta.

Heuristics: 1:3 2:3 3:3 4:2 5:3 6:2 7:n/a 8:3 9:n/a 10:3 = 22/32. Detector: 0 findings on 3 source files.

Specific to the product: yes on the landing page (real WhatsApp message, real screens); sign-up looks like another product.

- [P1] Paid plan cards have no button; only Grátis does. Fix: "Escolher Essencial" etc., leading to sign-up with the plan carried along. (/impeccable clarify)
- [P1] The hero shows Vitana's paid message with reply buttons beside "Grátis até 50 pessoas"; free invitations go from the couple's own WhatsApp, without those buttons. Fix: say it under the message, mark paid features where shown. (/impeccable clarify)
- [P1] On phones prices start 8.5 screens down (6911px of 11100) with no link to them. Fix: link "Grátis até 50 pessoas" to #precos, "Preços" in the nav, shorten the 4465px features section. (/impeccable distill)
- [P2] The three paid cards repeat the same four lines; Grátis and Pequeno both say "Até 50 pessoas". Fix: state shared features once, make people and price the difference. (/impeccable layout)
- [P2] Sign-up: violet gradient against the landing page's one accent, "seu" after "vosso", "O seu endereço" reads as a home address, no mention of free. (/impeccable polish)
- [P2] Phones: two identical red buttons always on screen; page text shows through the header. (/impeccable adapt)

Minor: old-style figures make "0 MZN" read as the letter o; the Recomendado tag pushes that card's price out of line; "toque." alone on the last headline line; no customer proof.
