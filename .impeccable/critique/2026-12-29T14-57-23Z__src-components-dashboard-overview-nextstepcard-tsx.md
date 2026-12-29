---
target: "first minutes after the account: place, guest, publish, send"
total_score: 28
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
target_identity: "file:/home/user/vitanatoo/src/components/dashboard/overview/NextStepCard.tsx"
target_fingerprint: "sha256:58af3f40390c4c82b21deadc14ff0c56a4db630b47ff6227bc45d1cbc38a5e3c"
target_path: /home/user/vitanatoo/src/components/dashboard/overview/NextStepCard.tsx
timestamp: 2026-12-29T14-57-23Z
slug: src-components-dashboard-overview-nextstepcard-tsx
---
⚠️ DEGRADED: single-context (no sub-agents: the owner hadn't asked for any). A new customer's first minutes on the free plan: created, place, first guest, publish, send by hand. 375 and 1280px.

28/40. Status 3, real-world match 3, control 3, consistency 3, error prevention 2, recognition 3, efficiency 2, visual design 3, recovery 3, help 3.

- [P1] The invitation sent by hand (whatsAppShareUrl, forSendingByHand) has one raw Google Maps link per moment, the same one three times with a single place, before the guest's own link: long, and WhatsApp previews a message's first link, so the map and not the invitation.
- [P1] "Enviar" marks the guest as contacted as soon as WhatsApp opens, sent or not; the next message is then the reminder. No undo.
- [P2] Mensagens on a phone: the first guest's "Enviar" is below the fold (row starts at 590 of 667, bar at 614).
- [P2] "Publicar o convite?" says the names become final in its smallest grey text, without showing them, under "Pode voltar a rascunho a qualquer momento".
- [P2] After the first guest is sent the dashboard has no next step: it should ask for more guests.
- [P3] Toasts cover "+" and the publish buttons for 4 s; the place step's time fields cut off AM/PM on a 12-hour browser (02:00 for 14:00).

Good: one next step at a time, place form, quiet Publicar until ready, no overflow, no page errors.
