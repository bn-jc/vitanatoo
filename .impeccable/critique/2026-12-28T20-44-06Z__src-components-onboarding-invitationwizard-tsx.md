---
target: onboarding
total_score: 26
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 4
target_identity: "file:/home/user/vitanatoo/src/components/onboarding/InvitationWizard.tsx"
target_fingerprint: "sha256:6db51caaa5cff6cb597ab85ed44cbd916a19893f141b1f1a029737a261a7941d"
target_path: /home/user/vitanatoo/src/components/onboarding/InvitationWizard.tsx
timestamp: 2026-12-28T20-44-06Z
slug: src-components-onboarding-invitationwizard-tsx
---
⚠️ DEGRADED: single-context (sub-agents only run when the user asks; same reviewer built it)

Seen on a production build at 360x676 and 1280x800, light and dark.

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | System status | 3 | |
| 2 | Real world | 3 | "Ele, o Ayla" |
| 3 | Control | 3 | |
| 4 | Consistency | 2 | vão / Escolha / vosso; light wizard, dark or violet dashboard |
| 5 | Error prevention | 2 | "está pronto" with no place, and hours that are a guess |
| 6 | Recognition | 2 | the rest of the templates hidden behind the bar |
| 7 | Efficiency | 3 | |
| 8 | Minimalist | 3 | |
| 9 | Error recovery | 3 | |
| 10 | Help | 2 | nothing says what's missing |
| **Total** | | **26/40** | |

Detector: source clean. In-page: 3 findings on the loading/dashboard glow and violet gradient, not the wizard.

## Priority issues
- **[P1] "Está pronto", but the invitation has no place.** The next step is adding guests; nothing asks for the place or to check the template's guessed hours (NextStepCard getNextStep, InvitationReady).
- **[P1] "Ver todos os modelos" is covered by the sticky bar** on a wedding at 360x676 and 1280x800 (LookStep, .onb-actions).
- **[P1] Step 2 shows strangers' names**, not the ones just typed.
- **[P1] Festa, the default for children, is the palest picture**; "azul e amarelo, foto redonda, confetes" isn't in it, and the envelope's seal covers the name.
- **[P2] The cover photo's payoff is a blurred photo** behind the closed cover.

## Minor
Profile button squeezed to about 17px at 360px; two "Adicionar foto de capa" on one screen; address mixes vocês/você/vós; wizard ignores dark mode; "Continuar" doesn't say where.
