---
target: /admin customer card and numbers
total_score: 25
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 3
target_identity: "file:/home/user/vitanatoo/src/components/admin/AdminConsole.tsx"
target_fingerprint: "sha256:33bc8fb6a0a6aca600eab50335ea9ebb84e4706ddd2468a3f27defd40145788c"
target_path: /home/user/vitanatoo/src/components/admin/AdminConsole.tsx
timestamp: 2026-12-24T12-37-58Z
slug: src-components-admin-adminconsole-tsx
---
⚠️ DEGRADED: single-context (sub-agents only run here when the user asks for them)

# /admin critique, 25/40 (Acceptable)

Heuristics 1-10: 3, 4, 3, 2, 2, 2, 1, 2, 3, 3. Detector: 0 findings. Seen with 12 customers, 1280 and 375 px, light and dark.

- [P1] No search or filter. 12 customers = 4,683 px on desktop, 8,225 px on a phone; Criar cliente fills the first screen and Planos sits at the very end. The API stops at 500 without saying so.
- [P1] The handover message exists only right after creating the account; an account handed over later, or by an added number, has nothing to copy.
- [P1] The plan select saves on change, with no confirmation or undo. "Sem plano" stops publishing and sending.
- [P2] CustomerCard: every action weighs the same or more than the name. A gradient button per invitation; own number shown twice; admin's own card offers "Adicionar número", which the server refuses.
- [P2] Phone: actions stack to two part-width rows per invitation, email breaks mid-word, plan price cut off, 32 px targets side by side ("Tornar principal", ×).
- [P2] "Apagar plano" dialog is trapped inside the Planos card (926x505 overlay in a 1280x900 window): needs Portal, as CustomerPhones has.
