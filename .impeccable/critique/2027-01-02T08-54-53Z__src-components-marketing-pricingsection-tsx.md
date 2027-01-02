---
target: prices with an offer, and the Oferta card
total_score: 23
max_score: 32
na_heuristics: 7,10
p0_count: 0
p1_count: 3
target_identity: "file:/home/user/vitanatoo/src/components/marketing/PricingSection.tsx"
target_fingerprint: "sha256:756dcb74d0503886538ee6379e9642a49673c2615b02610d511de3d08873303f"
target_path: /home/user/vitanatoo/src/components/marketing/PricingSection.tsx
timestamp: 2027-01-02T08-54-53Z
slug: src-components-marketing-pricingsection-tsx
---
# Critique: prices with an offer running, and the "Oferta" card
DEGRADED: single-context (sub-agents only on the user's request). Plus taste-skill, by eye: its checker timed out at 110s. Detector: no findings on the rendered page. 390 light and dark, 1280.
Heuristics: 1:3 2:3 3:3 4:3 5:2 6:3 7:n/a 8:3 9:3 10:n/a = 23/32.
- [P1] The offer contradicts the page: "Paguem quando quiserem" and "quem pagar até 5 de janeiro" in one section. (/impeccable clarify)
- [P1] Only the prices section knows of the offer. Nothing in the hero; on a phone its first lowered price is 1 822px into that section. An account on the free plan isn't told on its dashboard, nor in the receipt message. (/impeccable clarify)
- [P1] Extras at half the offer's price can cost more than the next plan: Essencial 750 + 100 people = 1 125 for 300, Completo 950 for 400; Pequeno + 50 = 750 for 150, as much as Essencial for 200. (/impeccable harden)
- [P2] /admin shows an offer's days without the year, so one set for the wrong year reads right and never starts. (/impeccable harden)
- [P2] "Até 200 pessoas" and "Até 5 de janeiro" on one card: the same word for people and for a date. (/impeccable clarify)
- [P2] The pink line splits the paid plans' heading from what they include, and the prices no longer line up across cards. (/impeccable layout)
- [P3] "Vazio: sem oferta" three times in the form.
