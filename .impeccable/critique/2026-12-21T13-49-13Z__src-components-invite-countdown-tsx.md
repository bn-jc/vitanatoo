---
target: Lilás e Ouro Rosa countdown tick sparkles
total_score: 20
max_score: 32
na_heuristics: 7,10
p0_count: 0
p1_count: 2
target_identity: "file:/home/user/vitanatoo/src/components/invite/Countdown.tsx"
target_fingerprint: "sha256:dcdd20c35f4392f4bdf42ba53dbb03b70cd5d5bfe0176ed772c90dc9c9ad0ea3"
target_path: /home/user/vitanatoo/src/components/invite/Countdown.tsx
timestamp: 2026-12-21T13-49-13Z
slug: src-components-invite-countdown-tsx
---
# Critique: Lilás e Ouro Rosa countdown tick sparkles (src/components/invite/Countdown.tsx)

Method: dual-agent (A: design review · B: detector + browser)

## Scores
| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 3 | The tick makes the live clock obvious |
| 2 | Match with the real world | 3 | Sparkles suit a party |
| 3 | User control and freedom | 1 | Runs forever and can't be paused (WCAG 2.2.2) |
| 4 | Consistency and standards | 2 | Flying burst vs the template's slow in-place twinkle; reduced motion handled differently |
| 5 | Error prevention | 3 | pointer-events none, never blocks a tap |
| 6 | Recognition rather than recall | 4 | No new text or choices |
| 7 | Flexibility and efficiency | n/a | Passive display |
| 8 | Aesthetic and minimalist design | 2 | Three tempos in one row: 1s flip, 1s spray, 2s glow |
| 9 | Error recovery | 2 | Pre-existing: freezes at 00 after the date, NaN for a bad date |
| 10 | Help and documentation | n/a | Decorative widget |
Total 20/32 (Acceptable)

## Priority issues
- [P1] Per-second spray runs forever, right above the RSVP buttons, with no pause. Fix: sparkle seconds for the first ~10 ticks after it scrolls into view, then only on minute/hour/day rollovers; nothing while off-screen, the tab is hidden, or an RSVP field has focus.
- [P1] Reduced motion hides the sparkles but the numbers still flip every second and glow forever (invite.css:203-207, pre-existing). Fix: rest .countdown-val's animations under reduced motion.
- [P2] Burst anchored at the number/label seam: pieces land on "SEGUNDOS" and, at 320px, rise into the gap under "HORAS". Fix: anchor to the digits' shoulders, only upward travel, shorter reach.
- [P2] Generic confetti gesture vs the template's own 3.2s twinkle (RegalPortrait.tsx). Fix: per-tick, 1-2 stars twinkle in place at the digits' shoulder; keep the spray for rollovers.
- [P3] Code: star path now in three files; <style> rendered inside the days item; finished bursts stay mounted; 100-120ms delays get cut at the 1000ms remount.

Detector: CLI clean (0). Live page: 17 findings, none from the sparkles (3 dark-glow = pre-existing countdown glow pulse; rest are template/page-wide). Sparkle contrast 5.2-6.4:1; no overflow at 320/375; one style tag; display:none under reduced motion.
