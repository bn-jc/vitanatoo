---
target: invitation first, account last
total_score: 30
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
target_identity: "file:/home/user/vitanatoo/src/components/onboarding/InvitationWizard.tsx"
target_fingerprint: "sha256:c24427e9160fb089f04dcc46aada35fca95bc3eb393eb5d181cb8eadd51b9c2f"
target_path: /home/user/vitanatoo/src/components/onboarding/InvitationWizard.tsx
timestamp: 2026-12-29T11-38-42Z
slug: src-components-onboarding-invitationwizard-tsx
---
⚠️ DEGRADED: single-context (no sub-agents: the owner hadn't asked for any). Invitation first, account last: home page to saved, phone 375, dark 360, desktop 1280.

30/40. Status 3, real-world match 4, control 2, consistency 3, error prevention 2, recognition 4, efficiency 3, visual design 3, recovery 3, help 3.

- [P1] The only line saying an account comes next (.onb-last) is hidden behind the sticky buttons at 320x568, 360x640, 375x640, 390x664, 1280x720 and 1280x800.
- [P1] A kept invitation is only found through the "guardar=1" link: leave, then "Entrar"/"Criar conta" from the home page, and /onboarding and /dashboard/new open empty, nothing mentions it.
- [P2] The account page isn't step 3: no "Passo 3 de 3", other header, labels and fields; its picture says "Nome & Nome". The login page doesn't show the invitation, and its "Voltar ao Início" leaves it.
- [P2] The home page never says you can see your invitation before creating an account.
- [P3] Sticky hover on touch rings a second template as if chosen (.onb-look-option:hover). "Guarde"/"entram" mixed address on one card. "Abrir"/"Fechar" 36px tall, "Entrar" 18px.

Detector: 0 findings.
