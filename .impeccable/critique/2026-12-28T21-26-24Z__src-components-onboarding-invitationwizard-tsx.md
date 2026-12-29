---
target: onboarding and first dashboard
total_score: 28
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 3
target_identity: "file:/home/user/vitanatoo/src/components/onboarding/InvitationWizard.tsx"
target_fingerprint: "sha256:0ce5e0807e364ea22930c626490d8a8d28c837494636f8eaaa585046e617300d"
target_path: /home/user/vitanatoo/src/components/onboarding/InvitationWizard.tsx
timestamp: 2026-12-28T21-26-24Z
slug: src-components-onboarding-invitationwizard-tsx
---
Method: single-context (no sub-agents: the owner hadn't asked for any). Walked in platform mode, free plan, wedding and child's birthday, 360x676 and 1280x800.

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | System status | 3 | "Rascunho" isn't explained |
| 2 | Real world | 3 | "Capítulo 1: A Chegada" as a field label |
| 3 | Control | 3 | |
| 4 | Consistency | 2 | red onboarding, violet dashboard |
| 5 | Error prevention | 3 | Publish offered before there's a place |
| 6 | Recognition | 3 | |
| 7 | Efficiency | 3 | |
| 8 | Minimalist | 2 | three place fields too many; a dashboard of zeros; the same offer three times |
| 9 | Error recovery | 3 | |
| 10 | Help | 3 | |
| **Total** | | **28/40** | |

Detector: source clean. In-page on the dashboard: 12 on a phone, 7 on a computer (violet gradient x3, glow, 10.4px bottom-bar labels x5, cards in cards x2, kicker).

Found and fixed during the run: [P0] every birthday dashboard crashed (birthdayRsvpDeadline given a full timestamp in invitation-ideas.ts).

## Priority issues
- **[P1] The place form is two phone screens long** (PlaceStep): an optional place under each of three moments, save button below the fold.
- **[P1] The free plan notice comes before the next step** on the first dashboard (PlanNotice).
- **[P1] "Publicar" is the loudest thing** on a draft with no place or guests, and publishing fixes the names.
- **[P2] A new dashboard is mostly zeros** (DashboardHero stats, PlanningProgress, RecentActivity).
- **[P2] Suggestions repeat what was just said**: the cover photo right after "Agora não", the opening right after InvitationReady explained it.

## Minor
Step 2's small pictures still carry other people's names; two paragraphs push the invitation down on InvitationReady; "ENVIADOS" touches its ring; violet gradient buttons.
