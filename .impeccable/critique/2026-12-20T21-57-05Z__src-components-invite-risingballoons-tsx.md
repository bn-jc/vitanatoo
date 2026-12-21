---
target: rising-balloons special effect on a birthday invitation
total_score: 13
max_score: 28
na_heuristics: 1,7,9
p0_count: 1
p1_count: 2
target_identity: "file:/home/user/vitanatoo/src/components/invite/RisingBalloons.tsx"
target_fingerprint: "sha256:70065ce22ae70b4502098062abd458083795b820239f5c1718987267cee056f0"
target_path: /home/user/vitanatoo/src/components/invite/RisingBalloons.tsx
timestamp: 2026-12-20T21-57-05Z
slug: src-components-invite-risingballoons-tsx
---
# Critique: rising-balloons special effect ("Balões a subir")

Method: dual-agent (A: design review · B: detector + browser), on a live birthday invitation (noite-de-festa), 320/375/1440, dark + light, reduced motion.

## Heuristics (13/28, Poor/Acceptable border; n/a: 1, 7, 9)
| # | Heuristic | Score |
|---|---|---|
| 1 | System status | n/a |
| 2 | Real world | 3 |
| 3 | User control | 1 |
| 4 | Consistency | 2 |
| 5 | Error prevention | 2 |
| 6 | Recognition (owner) | 2 |
| 7 | Flexibility | n/a |
| 8 | Aesthetic/minimalist | 1 |
| 9 | Error recovery | n/a |
| 10 | Help (owner) | 2 |

## Verdict
The balloon is real and specific; the staging (copied from confetti: in front of content, endless loop) is not.

## Priority issues
- [P0] Balloons cover content and actions (z-index 5 over every section, 92% opaque, 44-88px): RSVP deadline, "Não poderei ir", guest name, venue link. Fix: render behind content (zIndex -1 in the isolated root), like the decoration.
- [P1] Endless loop, no peak: starts behind the cover, never ends; motion >5s with no stop (WCAG 2.2.2; taste-skill pause rule). Fix: release on open (isOpened), rise once, a sparse trickle for <=45s, then rest; replay on "Confirmar Presença".
- [P1] Two balloon styles at once: noite-de-festa keeps its flat 55% decoration balloons under the glossy effect. Fix: hide decoration balloons when the effect is balloons; rename pills ("Balões nos lados" / "Balões a voar").
- [P2] Palette ignores theme/template: near-duplicate gold/red, black edge shading muddy on cream, pale/dark primaries vanish. Fix: color-mix shading, contrast check vs bg, drop near-duplicate party colours.
- [P2] Motion not fully real: rigid string pivoting at the top, ±6px sway, fade-out mid-air, lockstep pairs. Fix: pivot near knot, larger slower sway, trailing string, no end fade, decorrelate lanes.

## Detector
CLI: 0 findings on the three files. Overlay: 3 findings, none in the effect (10.4px/9.6px text, eyebrow chip). Clicks pass through (elementFromPoint hit page content at every balloon centre), no horizontal overflow, display:none under reduced motion, no measurable frame cost (4x throttle, headless).
