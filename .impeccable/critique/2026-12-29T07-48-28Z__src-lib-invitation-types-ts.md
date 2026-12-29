---
target: anniversary invitation type
total_score: 26
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 3
target_identity: "file:/home/user/vitanatoo/src/lib/invitation-types.ts"
target_fingerprint: "sha256:91028c30d004576793cef616b7ac7e7c9ff233bfba1e6d2fcea76fe013c2249c"
target_path: /home/user/vitanatoo/src/lib/invitation-types.ts
timestamp: 2026-12-29T07-48-28Z
slug: src-lib-invitation-types-ts
---
⚠️ DEGRADED: single-context (sub-agents only run when the user asks; same reviewer built it)

Seen on the dev server at 375px, light: wizard, dashboard, all five templates (years 1), marfim at 7 and 25, album at 25, card images.

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | System status | 3 | |
| 2 | Real world | 2 | drawn couple in tiara, gown and tuxedo |
| 3 | Control | 3 | |
| 4 | Consistency | 2 | names swap order between envelope and page |
| 5 | Error prevention | 3 | |
| 6 | Recognition | 2 | thumbnails say "O casamento de"; list titles cut |
| 7 | Efficiency | 2 | names retyped though their wedding is in the account |
| 8 | Minimalist | 3 | |
| 9 | Error recovery | 3 | |
| 10 | Help | 3 | |
| **Total** | | **26/40** | |

Detector: source clean (onboarding, invite, dashboard page). In-page detector not run. taste-skill's checkers not run (made for company sites); its principles used by eye.

## Priority issues
- **[P1] The drawn couple is still a bride and groom** (ScrollytellingCouple: tiara, gown, bow tie), on the four non-magazine templates.
- **[P1] On marfim, the default, no guest ever sees "Bodas de Prata" or the years on the cover.** The tag says "PARA {guest}" for a real guest (SealCover); under the seal it is only "ANIVERSÁRIO DE CASAMENTO" (coverEventLabel). In the preview, a year without a bodas name says it twice.
- **[P1] Nothing asks for a photo of the two together.** Two separate portrait frames, as for a wedding; without photos, two big letters.
- **[P2] The seal image leaves out the years** (invite-image-seal eventLabel).
- **[P2] Picker thumbnails say "O casamento de"**.

## Minor
Flowers clipped at the wreath's edges on the seal image (older, weddings too); "25 Anos de / Casados" breaks badly; envelope "Maria & Amílcar" then "Amílcar & Maria" (older rule); list title cut at "1 a..."; PlaceStep time field (7.5rem) hides AM/PM, so 18:00 reads 06:00 on a 12-hour phone; two-line name touches the date.
