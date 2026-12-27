---
target: brand landing page
total_score: 22
max_score: 32
na_heuristics: 7,9
p0_count: 0
p1_count: 3
target_identity: "file:/home/user/vitanatoo/src/components/marketing/MarketingLanding.tsx"
target_fingerprint: "sha256:8ba6724df50999a4bc6302a341778d2560a6e0d1d3d298429a25c00059333205"
target_path: /home/user/vitanatoo/src/components/marketing/MarketingLanding.tsx
timestamp: 2026-12-27T17-36-45Z
slug: src-components-marketing-marketinglanding-tsx
---
⚠️ DEGRADED: single-context (sub-agents are only used in this session when the user asks for them)
Target: brand landing page. Live vitana.rsvp (platform mode, real plans) at 1440 and 390; the new footer contact on a local marketing-mode build. Mode: Persuade.

Heuristics: 1=3, 2=4, 3=3, 4=2, 5=2, 6=3, 7=n/a, 8=3, 9=n/a, 10=2 -> 22/32 (Acceptable).

Detector: source scan 0, URL scan 0, no overlay injected. taste-skill consistency.mjs --quick (1440, 390): 24 FAIL / 13 WARN. Real: hero 32px inside the nav edge, body text 5.05-5.27:1 (AA pass, below taste's 7:1), no hard fact on the first screen, icon-list text off the column. False here: phone-number (the brief gives it), no-visual (drawn mocks), stagger (alternating rows).

Priority issues:
[P1] The contact sits only in the footer, 5,600px down (8,500 on a phone), while Preços has "1 500 – 2 500", "12 000+" and "nós configuramos" with no button on any card. Fix: a WhatsApp line under the prices, and Premium's own action.
[P1] FAQ says guests' data is "não partilhado com terceiros"; the terms (section 9) say it is shared with WhatsApp (Meta) and the hosting providers. Fix: say the same as the terms.
[P1] Every picture is the one cream Marfim design; the other models are only behind "Ver exemplos". Fix: a row of real models from public/demo-art/ecras.
[P2] The M-Pesa mock shows 842217064, a dialable number (also the ADMIN_PHONES example). Fix: an obviously fake number.
[P2] Voice switches: "vosso/Criem" everywhere, "Pode montar... publica-o" under the prices.

Minor: Premium's "Cartões para imprimir (PNG e PDF)" etc. come from /admin plans; "O mais escolhido" needs to be true; "Entrar" is a 22px-high tap target; accent H1 leaves "toque." alone on a line; "Um código no link impede que outros o abram" overstates (anyone with the link can open it, terms section 4).
