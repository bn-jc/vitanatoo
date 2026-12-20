---
target: marketing landing page
total_score: 28
max_score: 36
na_heuristics: 7
p0_count: 0
p1_count: 2
target_identity: "file:/home/user/vitanatoo/src/components/marketing/MarketingLanding.tsx"
target_fingerprint: "sha256:35f19e316bdd34bc059b5243ff1395ddece35a4b4a7cf8cba3ba03963c86538f"
target_path: /home/user/vitanatoo/src/components/marketing/MarketingLanding.tsx
timestamp: 2026-12-20T10-28-32Z
slug: src-components-marketing-marketinglanding-tsx
closed: true
---
Method: dual-agent (A: design review · B: detector + browser overlay + taste-skill consistency.mjs)
Target: brand landing page, src/components/marketing/MarketingLanding.tsx (INSTANCE_MODE=marketing, WhatsApp set; platform variant from source). Mode: Persuade.

Heuristics: 1=3, 2=3, 3=3, 4=3, 5=3, 6=4, 7=n/a, 8=3, 9=3, 10=3 -> 28/36 (78%, Good). Previous run 19/32 scored without heuristic 10.

Specificity: content authored (real vitana_convite_casamento message as hero, Mozambican names, M-Pesa/e-Mola/mKesh, vocês); frame still category-standard (heart logo, accent second line in H1, alternating text+picture rows, 3 steps, FAQ, "Prontos para...?"). No photography of people; two of three feature pictures are dashboard tables.
Detector: source scan 0, URL scan 0 at 1440/768/390/320, overlay console "No anti-patterns found". consistency.mjs 77 FAIL / 15 WARN, mostly one-section-per-screen rhythm (section-height 26, container-edges 16, one-section 7) and sample-UI false positives; real: heading-scale on h3.journey-title (18px to 33.6px), copy-fact (no number on first screen), copy-actions (two labels for one wa.me link), cta gap over features, .journey-more divider, journey-points 6px offset; body text 5.1-5.3:1 (AA pass, below taste's 7:1).

Priority issues:
[P1] No price or timeline anywhere; cost is the first question and the only way to learn it is a WhatsApp chat. Fix: one price line near the closing CTA ("A partir de X MT") plus an FAQ "Quanto custa?" with what's included and how long it takes.
[P1] Sells the dashboard, not the moment: no photos, 2/3 feature visuals are admin tables, the invitation itself only appears as the hero's share card. Fix: lead features with what the guest sees (demo-marfim opened on a phone: cover, programme, gift list), replace SeatingVisual with the guest's table reveal, keep at most one dashboard picture.
[P2] H1 "O convite digital do vosso dia" is generic and reads as wedding-only; the differentiator sits in the grey paragraph. Fix: headline that describes the hero, e.g. "Os vossos convidados recebem no WhatsApp e confirmam num toque".
[P2] Repetition and length: steps restate hero and features, FAQ "Como começamos?" restates steps; ~9 screens on a phone, hero ends 417px below the fold at 390. Fix: fold steps into the closing section, FAQ to 5-6 (add price), "E ainda" to 4.
[P2] Platform mode (now the main product) has no sticky action on phones: StickyContactBar renders only for !selfService && contactUrl. Fix: let the bar take an internal link and show "Criar o meu convite".

Minor: "Falar connosco" (nav) vs "Falar no WhatsApp" for the same link, "Criar convite" vs "Criar o meu convite"; "Falem connosco" step h3 at 18px next to 33.6px journey titles; journey-points icons 6px off the text edge; E ainda 5th item alone on a second row; hero paragraph centred grey on phones; ~120px empty under the hero at 1440 (min-height 100vh); example addresses follow APP_URL (showed localhost:3000 in this run, check production APP_URL); external WhatsApp links use the same arrow as internal links; hero message opens "Estimado(a)... o(a)" (the approved template, can't change here).

Questions: Why does a wedding brand show no people? If "Quanto custa?" is every couple's first message, why make them ask? Is the product the dashboard or the moment a tia taps "Confirmar presença"?
