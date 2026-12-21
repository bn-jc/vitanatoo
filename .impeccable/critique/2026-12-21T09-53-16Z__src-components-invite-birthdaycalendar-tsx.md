---
target: birthday calendar
total_score: 16
max_score: 24
na_heuristics: 3,5,9,10
p0_count: 0
p1_count: 3
target_identity: "file:/home/user/vitanatoo/src/components/invite/BirthdayCalendar.tsx"
target_fingerprint: "sha256:2ad6da6983f46e242ee53eb6e13c79b80daf39180a2a494f5fe50fea45c9064b"
target_path: /home/user/vitanatoo/src/components/invite/BirthdayCalendar.tsx
timestamp: 2026-12-21T09-53-16Z
slug: src-components-invite-birthdaycalendar-tsx
---
Method: dual-agent (A: design review · B: detector + browser), plus a taste-skill pass in the parent.

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 3 | Past date leaves an empty hole; 8px jump when the countdown appears |
| 2 | Match system / real world | 3 | PT labels and Monday start right; weekday and time never said in words |
| 3 | User control | n/a | display only |
| 4 | Consistency | 3 | Regal faithful; circled day in old-style serif numerals; card inside card |
| 5 | Error prevention | n/a | display only |
| 6 | Recognition over recall | 2 | Weekday must be traced up the column; calendar replaced the written date |
| 7 | Flexibility | 2 | Looks tappable, no "add to calendar" |
| 8 | Aesthetic / minimalist | 3 | Three looping decorations, eyebrow year, nested panel |
| 9 | Error recovery | n/a | display only |
| 10 | Help | n/a | display only |
| Total | | 16/24 (67%) | Acceptable |

Priority issues:
- [P1] Countdown unread by Android screen readers (role="text" + aria-hidden children); party day not marked; no date sentence.
- [P1] Contrast: regal gradient's dark band under countdown text (Noite Lilás ~3.2:1, Lilás Ouro Rosa ~3.45:1, Princesa thin at 4.4-5.5:1); Noite de Festa light mode white on #B7791F 3.64:1 and weekday labels.
- [P1] Party variant generic, fun lives in looping decoration not in the number; "É hoje!" not celebrated.
- [P2] Crown/hat topper touches the day above; circled numeral in old-style serif drops off the baseline.
- [P2] Past date leaves a 118px empty panel; reserved height 8px short (layout shift); 6-week months change card height.

Taste pass: card nested in card (and in the regal frame: three boxes deep); year as eyebrow over the month; 10.9px weekday labels; endless loops (twinkle reads as random blinking); balloons triple up on Noite de Festa.
