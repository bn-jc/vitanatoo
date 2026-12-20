---
target: Lilás e Ouro Rosa template
total_score: 24
max_score: 32
na_heuristics: 7,10
p0_count: 0
p1_count: 2
target_identity: "file:/home/user/vitanatoo/src/lib/templates.ts#lilas-ouro-rosa"
timestamp: 2026-12-20T14-46-24Z
slug: src-lib-templates-ts-lilas-ouro-rosa
---
Method: dual-agent (A: design review · B: detector + browser)

## Design Health Score
| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 3 | Disabled guestbook send (1.63:1) looks broken |
| 2 | Match system / real world | 4 | Natural invitation metaphor, Portuguese copy |
| 3 | User control and freedom | 3 | Dark toggle drops the template's colours |
| 4 | Consistency and standards | 3 | Rose gold changes character: pinkish on cover, brick on beige |
| 5 | Error prevention | 3 | Fine |
| 6 | Recognition rather than recall | 3 | Nav labels 8.3px |
| 7 | Flexibility and efficiency | n/a | One-shot guest surface |
| 8 | Aesthetic and minimalist design | 2 | Beige-dominant inside page, brown confetti, empty bands |
| 9 | Error recovery | 3 | Not exercised |
| 10 | Help and documentation | n/a | Invitation |
| Total | | 24/32 | Good |

## Priority issues
- [P1] Rose gold #90524A reads brick/terracotta (hue 7°). Fix: #8A4E57 (hue 351°): 5.48/5.13/4.79, onPrimary 6.03.
- [P1] Rose and lilac weak after the cover (~65% beige, rose only as small text, accent invisible 1.12:1). Fix: secondary #6F55A0 (text-capable lilac), stronger accent ~#EFC9D3; or lilac owns the page.
- [P2] Low-contrast shared form states: RSVP small print 3.85, guestbook labels 2.46, disabled send 1.63 (shared components).
- [P2] Dark mode is generic black. Fix: a plum dark palette (needs a small code path or Dark category with defaultTheme light).
- [P3] Reveal breaks the princess story (crown only on cover); regal-layout bottom nav covers "Faz 7 anos" at 1280.

Detector: CLI clean; page overlay: undersized nav labels (shared, invite.css:563), low-contrast RSVP small print and guestbook labels (shared), ai-color-palette/radial-spotlight-glow/gradient-text on the regal layout (false positives: deliberate, brief pins lilac).
