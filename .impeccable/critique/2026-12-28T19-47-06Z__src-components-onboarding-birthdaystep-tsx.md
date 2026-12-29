---
target: onboarding (birthday form, wedding wizard, welcome window) and the photo window
total_score: 20
max_score: 40
na_heuristics: 
p0_count: 1
p1_count: 3
target_identity: "file:/home/user/vitanatoo/src/components/onboarding/BirthdayStep.tsx"
target_fingerprint: "sha256:9df14d37129557c5c1862edb34c892dbd4d2d4f0e61380ee4ca8d7e54d57c0d1"
target_path: /home/user/vitanatoo/src/components/onboarding/BirthdayStep.tsx
timestamp: 2026-12-28T19-47-06Z
slug: src-components-onboarding-birthdaystep-tsx
---
⚠️ DEGRADED: single-context (sub-agents are only started in this session when the user asks for them)

Scope: birthday form, wedding wizard, welcome window, photo window (after its fix). Rendered at 360x676 and 1440x900; button positions also measured at 390 and 430.

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of status | 2 | Step 2 opens scrolled past its title |
| 2 | Match with real world | 2 | "Template", "Clique no botão pontilhado", a wedding message on birthdays |
| 3 | Control and freedom | 3 | Everything can be changed later |
| 4 | Consistency | 2 | Birthday is one long page, wedding is two steps; "Template" and "Modelo" |
| 5 | Error prevention | 2 | Disabled button doesn't say what's missing |
| 6 | Recognition | 2 | Birthday templates are a colour and an emoji; Revista's thumbnail is blank |
| 7 | Efficiency | 2 | Seven templates and six relations stacked on a phone |
| 8 | Minimalist design | 1 | 23 controls; every selected pill looks like the main button |
| 9 | Error recovery | 2 | |
| 10 | Help | 2 | Long help text on optional questions |
| **Total** | | **20/40** | |

Design specificity: weak. A generic form with a glow; it never shows the invitation being made.

Detector: 1 finding, a false positive (a lucide icon imported as Img, PhotoRolesSummary.tsx:17).

## Priority issues
- **[P0] Wedding "Criar Convite" is off the screen on phones.** At 360, 390 and 430px only about 45px of it shows; the page becomes 561-701px wide. `.onboarding-actions .btn { width: 100%; flex: none }` inside an inner row. "Adicionar depois", beside it, does the same thing.
- **[P1] The birthday form is four phone screens long** (2745px at 360x676), its button at 2644px; 23 controls.
- **[P1] The welcome window** says "casamento" on birthdays, its text contrast is 2.2:1 and it stands between the customer and their invitation.
- **[P1] Templates aren't shown** as what they are; the choice is made on a colour and a name.
- **[P2] Wedding step 2 asks for photos as homework** ("0% Concluído", "Mínimo de 4 Fotos") though they're optional.
- **[P2] Step 2 opens scrolled past its title** on phones.

## What works
Few required answers; the live wedding preview with their own names; relation and family are optional.

Personas: a first-timer from an ad on a small phone meets the long form, then the wrong message; a couple on a phone can't reach the main button.
