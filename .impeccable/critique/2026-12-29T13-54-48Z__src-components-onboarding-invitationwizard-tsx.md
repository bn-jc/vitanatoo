---
target: invitation first, account last, second look
total_score: 33
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 0
target_identity: "file:/home/user/vitanatoo/src/components/onboarding/InvitationWizard.tsx"
target_fingerprint: "sha256:40643d8faf4715fca5ef0d2adcbb0057bcb8232a77a59a3fa981132d8adc83a9"
target_path: /home/user/vitanatoo/src/components/onboarding/InvitationWizard.tsx
timestamp: 2026-12-29T13-54-48Z
slug: src-components-onboarding-invitationwizard-tsx
---
⚠️ DEGRADED: single-context (no sub-agents: the owner hadn't asked for any). Invitation first, account last, second look: all templates, the invitation scrolled through, sign-up errors, a wrong code, reload, back, tablet.

33/40. Status 3, real-world match 4, control 4, consistency 3, error prevention 3, recognition 3, efficiency 3, visual design 3, recovery 3, help 4.

- [P2] The full preview (FullPreview) only offers "Fechar": no way on to "Guardar o convite" at the best moment.
- [P2] "Ver todos" adds templates out of sight: 0% of the new ones visible at 320x568, 360x640 and 1280x720, 16% at 375x667. Picking a lower one leaves the big picture mostly scrolled off.
- [P2] "Este número já tem conta. Entrar" opens login with the phone empty.
- [P2] Noite de Festa, the first choice for a grown-up's birthday, opens with the envelope's seal over the name (existing template: only change what new invitations start with).
- [P3] "4 tentativa(s) restante(s)"; the preview's footer link "Quero um convite assim" opens our own home page in another tab and counts as a visit from an invitation; the button bar is 98px tall.

Good: back and reload lose nothing on any step; answering inside the preview saves nothing. Detector: 0 findings.
