---
target: onboarding and first dashboard, with the new recommendations
total_score: 31
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 1
target_identity: "file:/home/user/vitanatoo/src/components/onboarding/InvitationWizard.tsx"
target_fingerprint: "sha256:76f3af4e0a8a9da566917b3a4007cd190476d2dca5a068c63b14bc629dcb822c"
target_path: /home/user/vitanatoo/src/components/onboarding/InvitationWizard.tsx
timestamp: 2026-12-29T07-20-47Z
slug: src-components-onboarding-invitationwizard-tsx
---
⚠️ DEGRADED: single-context (no sub-agents: the owner hadn't asked for any). Platform mode, free plan, at 360x676 and 1280x800: a wedding and a child's birthday with the new recommendations, the settings each one opens, the publish dialog, and dark mode.

## Design health
| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | System status | 3 | nothing says what's missing when publishing |
| 2 | Real world | 3 | music asks for an MP3 file |
| 3 | Control | 3 | |
| 4 | Consistency | 3 | three red buttons once there's a guest |
| 5 | Error prevention | 3 | |
| 6 | Recognition | 3 | |
| 7 | Efficiency | 3 | back to the card and down again after each one |
| 8 | Minimalist | 3 | cover photo offered twice |
| 9 | Error recovery | 4 | |
| 10 | Help | 3 | |
| **Total** | | **31/40** | |

Detector: 2 on the dashboard page. The "Rascunho" line over the names (a status, false positive) and a red glow under a button.

## Priority issues
- **[P1] A recommendation can land on a closed, switched-off section** (SettingsSection opens on #id only when it's on): "A vossa história" on the wedding templates that start with showStory false; the same for any section turned off.
- **[P2] Publishing says nothing about what's missing**: the card is about 900px down on a phone, and the dialog is the last chance.
- **[P2] The birthday's "Música de fundo" needs an MP3 file**, hard on a phone (MusicSettings).
- **[P2] The card says what, not why** (IdeasCard): its line repeats the four names.
- **[P2] No way on to the next one**: after each, back to Início and down the page.

## Minor
"Ver Convite" goes red again with the first guest, beside two "Publicar"; "Vídeo do Casal" on a birthday; on a phone the back arrow touches the moon in Editar, and text shows through that bar.
