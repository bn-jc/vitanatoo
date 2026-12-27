---
target: /admin with moving an invitation
total_score: 29
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
target_identity: "file:/home/user/vitanatoo/src/components/admin/AdminConsole.tsx"
target_fingerprint: "sha256:730d452270ffe6d466203009b47e1d822cf6f04091fb4a0752570771365fdf4d"
target_path: /home/user/vitanatoo/src/components/admin/AdminConsole.tsx
timestamp: 2026-12-27T06-29-09Z
slug: src-components-admin-adminconsole-tsx
---
⚠️ DEGRADED: single-context (sub-agents only run here when the user asks for them)

# /admin critique with the move flow, 29/40 (Good)

Heuristics 1-10: 2, 4, 3, 3, 3, 2, 3, 3, 3, 3. Detector: 0 findings (source and rendered page). Seen with 12 customers at 1280 and 375 px, light only.

- [P1] A move ends in the wrong place. The result is a line in the old owner's row; the next steps (plan, handover message, check the invitation) are in the new owner's row, closed, to be found again. With "Por publicar" or a search on, the old row can leave the list and take the confirmation with it (reproduced).
- [P1] The confirmation leaves out what matters about plans. A plan that doesn't fit is refused only after confirming. A published invitation moved to a customer with no plan stays online, while the dialog says they "não pode publicar".
- [P2] The picker is a plain select of every customer (up to 500), newest first, no search, no plan shown. Two customers with the same name differ only by number.
- [P2] Keyboard focus falls to the page body after Cancelar and after a move, so a keyboard or screen-reader user starts again from the top.
- [P2] Planos sits open under the customers: about 1,000 px on a phone, for something rarely changed; its arrow and delete buttons are 34 px wide.

Minor: "Entrar como cliente" and "Abrir painel" look alike and both log you in as the customer; Equipa's row says "Ainda sem convites. Entre como cliente" about our own account; labels "Desde" and "Cliente desde" repeat.
