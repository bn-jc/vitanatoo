---
target: reworked invitation templates and galleries
total_score: 18
max_score: 28
na_heuristics: 7,9,10
p0_count: 0
p1_count: 3
target_identity: "file:/home/user/vitanatoo/src/lib/templates.ts"
target_fingerprint: "sha256:81e5c90146a71ab12525aedecd6f03f843b4910ac996574b783069bbcd44f3d7"
target_path: /home/user/vitanatoo/src/lib/templates.ts
timestamp: 2026-12-24T06-31-05Z
slug: src-lib-templates-ts
---
DEGRADED: single-context (sub-agents not requested by the user)

Target: the six reworked templates (demos) and /templates, /demos. Seen at 375 and 1280 (Marfim's opened page and Portas/Livro on phones by measurement only).

Heuristics (18/28; 7, 9, 10 n/a): status 3, real world 3, control 3, consistency 2, error prevention 2, recognition 3, minimalist 2.

Specificity: Revista is authored. The other four weddings differ in cover, gallery and one extra, but share the page between them. Detector: 1 finding, a false positive (PhotoRolesSummary `Img` is an icon).

Priority issues
- [P1] Mpingo Real opens white on a light-mode phone; gold on white is about 2.1:1 (names, section title, RSVP button). Its card shows black. No defaultTheme or lightColors.
- [P1] First screen after the cover shows only "Casamento" on Mpingo and Album, no names or date; mostly empty.
- [P1] Gallery cards don't show the features: blank shapes, `about` for Mpingo and Marfim only names colours, /templates sample date (19 Dec 2026) has passed.
- [P2] Album demo: envelope says "Célia & Nuno", page and note say "Nuno & Célia" (no nameOrder in the demo, envelope falls back to bride-first); the seal covers the names.
- [P2] Shared parts give the sameness away: the same welcome sentence on all five weddings, same couple photos on four, magenta mural avatars.

Minor: nav labels 8.3px; muted "não é extensível" note about 4.1-4.3:1; map links 32px tall; Mpingo gallery is a long single column on phones; floating buttons sit over text while scrolling.
