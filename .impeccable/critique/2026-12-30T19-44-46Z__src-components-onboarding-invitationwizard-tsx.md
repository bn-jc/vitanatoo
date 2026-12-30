---
target: onboarding
total_score: 29
max_score: 40
p0_count: 0
p1_count: 2
target_identity: "file:/home/user/vitanatoo/src/components/onboarding/InvitationWizard.tsx"
target_fingerprint: "sha256:5bf762ee11cf5786d0ae6588f8cd1291fc374b667548b32f79497eb2aa189d40"
target_path: /home/user/vitanatoo/src/components/onboarding/InvitationWizard.tsx
timestamp: 2026-12-30T19-44-46Z
slug: src-components-onboarding-invitationwizard-tsx
---
# Critique: onboarding (/criar-convite to /criar-conta), 30 December 2026

Score 29/40 (status 3, real world 3, control 4, consistency 3, error prevention 1, recognition 3, efficiency 3, minimalism 3, recovery 3, help 3). The code screen was only measured with mocked endpoints. Detector: 0 findings on onboarding rules; overlay: 2 nested cards, each framing a picture of the invitation. Contrast AA passes in light and dark.

## Priority issues (all fixed in the same change)
- P1: a wedding less than a week away opened with answers already closed.
- P1: a date already past went straight through step 1.
- P2: opening the invitation, the best moment, was a small button; tapping its picture did nothing.
- P2: the account step put the preview and a plan box before the first field.
- P3: choices ignored the arrow keys; the invitation in the full preview couldn't be reached by keyboard, nor closed with Escape from inside; focus was lost between steps; code boxes had no focus ring and kept one digit of an autofilled code.

## Direction from the owner
Show features by solving a problem the host already knows, one per step, in our own words.

## Left as is
- The server still accepts a past date (POST /api/invitations): a test states it on purpose; the wizard, the only caller, refuses it.
- Unselected input borders are 1.26:1 (WCAG 1.4.11 asks 3:1), app-wide.
