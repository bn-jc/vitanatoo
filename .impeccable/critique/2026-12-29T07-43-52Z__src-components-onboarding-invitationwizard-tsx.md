---
target: the new recommendations
total_score: 32
max_score: 40
p0_count: 0
p1_count: 2
target_identity: "file:/home/user/vitanatoo/src/components/onboarding/InvitationWizard.tsx"
target_fingerprint: "sha256:76f3af4e0a8a9da566917b3a4007cd190476d2dca5a068c63b14bc629dcb822c"
target_path: /home/user/vitanatoo/src/components/onboarding/InvitationWizard.tsx
timestamp: 2026-12-29T07-43-52Z
slug: src-components-onboarding-invitationwizard-tsx
---
⚠️ DEGRADED: single-context (no sub-agents: the owner hadn't asked for any). The new recommendations: dashboard card, the settings each opens, the "Seguinte" bar and the publish question, at 375x740 and 1280x900 dark.

32/40. Status 4, real-world match 4, control 3, consistency 3, error prevention 3, recognition 3, efficiency 3, visual design 3, recovery 3 (not retested), help 3.

- [P1] "Seguinte: Balões a voar" opens the style page with the option about 1,000px below the fold.
- [P1] "Foto de capa" opens the envelope styles, not the photo picker.
- [P2] The card starts at 1,036px on a 740px screen once there's a guest.
- [P2] "A vossa história" is an empty box with formatting tools first.
- [P2] "Guardado" is the loudest button while nothing needs saving.
- [P3] Faint text on the next-step card (3.8 and 4.3); bar and bottom menu take almost a fifth of a phone; nothing marks finishing all four.

Detector on the two live pages: 6 findings (2 low-contrast and 1 skipped heading real; 1 kicker and 2 nested-cards false positives).
