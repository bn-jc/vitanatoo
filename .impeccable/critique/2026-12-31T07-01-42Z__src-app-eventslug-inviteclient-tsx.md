---
target: guest invitation
total_score: 20
max_score: 36
na_heuristics: 10
p0_count: 0
p1_count: 5
target_identity: "file:/home/user/vitanatoo/src/app/[eventSlug]/InviteClient.tsx"
target_fingerprint: "sha256:d375ba3b5172a207791a956b1c393665b9f99933588e2d25b921c19cfcbefebf"
target_path: /home/user/vitanatoo/src/app/[eventSlug]/InviteClient.tsx
timestamp: 2026-12-31T07-01-42Z
slug: src-app-eventslug-inviteclient-tsx
---
# Critique: the guest invitation

Score 20/36 (help n/a). Seen as a guest on real invitations (older settings) and the demos (new-invitation settings), at 320, 375 and 1440, light and dark. Detector: 0 findings in src/components/invite, 2 advisory false positives in invite.css.

Scores: status 2, real world 3, control 2, consistency 3, error prevention 2, recognition 2, efficiency 2, aesthetic 3, recovery 1.

## Priority issues
1. [P1] A failed RSVP looks like nothing happened: the error is drawn above the countdown, 77-549px above the screen, not announced. For a party of 3, "Presença Confirmada!" also lands above the screen.
2. [P1] On a slow phone the cover's button shows at 2.7s but works at about 7s; an early tap is lost.
3. [P1] A custom main colour is unreadable in the other theme: demo-princesa dark 1.16-2.06:1, the confirm button included (themedColors() in invite-colors.ts). Older Mpingo Real invitations: about 2.1:1.
4. [P1] Envelope cover over a photo: "Abrir convite" about 1.4:1, the seal covers the names, tapping the envelope does nothing.
5. [P1] Gift account: the copy button is 16x16px and unnamed, and "Copiado!" shows even when copying failed (Registry.tsx:37).
6. [P2] A returning guest sees the whole opening again (4.7s; about 9s with the photo moment), and nothing at the top says they answered.
7. [P2] "A Minha Mesa" covers content; the nav's "RSVP" stops at the countdown; a guest who declined is still told "Lugar Reservado!".
8. [P2] RSVP card order: rules before the question; "feedback" wording; three calendar brands and no time or place once confirmed.
9. [P2] Unnamed buttons (Portas seal, theme, music, copy, table close), table dialog without focus or back handling, mural fields without names, endless motion under reduced motion.

## Minor
- Mural labels 2.3-2.7:1; venue names 11.5px; nav labels 8.3px on older invitations.
- "Convidam vos ao" is still the database default (schema.prisma).
- Demo music is 2.5MB of a 3.0-3.4MB visit and starts with the opening tap.
- After the deadline there is no "fale com os noivos".
- A story-book birthday made through the API alone reads "Convite de Casamento" (test data; the wizard sets it).
