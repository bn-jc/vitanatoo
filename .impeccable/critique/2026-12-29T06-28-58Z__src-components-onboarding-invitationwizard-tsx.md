---
target: onboarding and first dashboard
total_score: 30
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
target_identity: "file:/home/user/vitanatoo/src/components/onboarding/InvitationWizard.tsx"
target_fingerprint: "sha256:76f3af4e0a8a9da566917b3a4007cd190476d2dca5a068c63b14bc629dcb822c"
target_path: /home/user/vitanatoo/src/components/onboarding/InvitationWizard.tsx
timestamp: 2026-12-29T06-28-58Z
slug: src-components-onboarding-invitationwizard-tsx
---
⚠️ DEGRADED: single-context (no sub-agents: the owner hadn't asked for any). Walked in platform mode, free plan: wedding and child's birthday at 360x676, wedding at 1280x800, plus errors, all templates, photo added and dark mode.

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | System status | 3 | |
| 2 | Real world | 3 | template button only says "Marfim Floral" |
| 3 | Control | 3 | |
| 4 | Consistency | 3 | two filled red buttons compete |
| 5 | Error prevention | 2 | one place is put on every moment, silently |
| 6 | Recognition | 3 | |
| 7 | Efficiency | 3 | |
| 8 | Minimalist | 3 | |
| 9 | Error recovery | 4 | |
| 10 | Help | 3 | |
| **Total** | | **30/40** | |

Detector: source clean. In-page: 1 on each dashboard (the "Rascunho, por publicar" line over the names; it is a status, false positive).

## Priority issues
- **[P1] One place goes on all three wedding moments without saying so** (PlaceStep, withPlace): the church ceremony gets the hall's name and map link unless "Noutro sítio?" is tapped.
- **[P1] The first wedding template promises a paid feature**: Marfim's `about` says "o mapa da mesa de cada convidado"; the free plan has no tables.
- **[P2] The invitation comes third on its own reveal** (InvitationReady, phone): title, sentence and two buttons first; the invitation is cut by the bottom bar.
- **[P2] "Ver Convite" is as red as the next step**, both on screen on a computer (DashboardHero).
- **[P2] A locked "Exportar PDF" is among the first buttons** of an empty draft (DashboardHero).

## Minor
Text shows through the phone's bottom bar; "Marfim Floral" button doesn't say it changes the template; on a computer the countdown sits alone in a corner; "como no modelo" explains the opening in our words.
