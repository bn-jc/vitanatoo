---
target: /admin and /admin/planos
total_score: 26
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
target_identity: "file:/home/user/vitanatoo/src/components/admin/AdminConsole.tsx"
target_fingerprint: "sha256:82be8beb55104fa2ea18bc0db41472dfcd45995ba7fe1c53251bcc953cacc404"
target_path: /home/user/vitanatoo/src/components/admin/AdminConsole.tsx
timestamp: 2026-12-28T18-25-03Z
slug: src-components-admin-adminconsole-tsx
---
DEGRADED: single-context (sub-agents run only when the user asks). Reviewed /admin and /admin/planos at 1280 and 375 with 13 customers, mode Operate.

Heuristics: 1:3 2:3 3:3 4:2 5:3 6:2 7:2 8:2 9:3 10:3 = 26/40. Detector: 0 findings in source, 0 in the page on /admin, 1 (not named in the console) on /admin/planos. Taste: a marketing-site skill, so only its shared rules applied (one button system, one main action, no violet, no fact twice).

- [P1] "Dar plano", the everyday job, is the faintest control in an open row (grey underlined 13.6px), while "Entrar como cliente", "Abrir painel" and "Copiar mensagem de entrega" are buttons. Fix: make it the row's one filled button. (/impeccable layout)
- [P1] Two customers can have "Alterar conta" on at once, and on a phone the customer's name scrolls away before the plan and move actions. Fix: one at a time, and keep the name and "Concluir" in sight while it's on. (/impeccable harden)
- [P2] Confirming and removing look the same: the brand crimson and the danger red are near twins. Fix: a dark button for ordinary changes in /admin, red only for taking something away. (/impeccable colorize)
- [P2] The list doesn't say who needs something: rows read "Grátis, Sem convites", and an extra day waiting for payment shows only inside. Fix: next event date in every row and an "Outro dia por pagar" mark and filter. (/impeccable layout)
- [P2] /admin/planos lists five hidden old plans before the three on sale; payment numbers come last. Fix: on sale first, hidden ones folded away, payment numbers on top. (/impeccable distill)

Minor: pink and violet glow behind a work page; /admin stays light when dark mode is saved; a serif for section titles; about 90px empty at the top on phones; "Endereço" alone on a second row in Criar cliente; "Concluir" and "Fechar" drop typed text without asking; each plan says its people limit twice; "Abrir painel" looks like "Ver convite" but changes who you're logged in as.
