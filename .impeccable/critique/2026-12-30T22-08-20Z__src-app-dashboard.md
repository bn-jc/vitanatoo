---
target: dashboard
total_score: 28
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 5
target_identity: "file:/home/user/vitanatoo/src/app/dashboard"
timestamp: 2026-12-30T22-08-20Z
slug: src-app-dashboard
---
# Critique: owner dashboard (/dashboard/[id] and its areas)

Score 28/40. Seen at 320, 375, 1024 and 1440, light and dark, with an empty account and one with 62 guests.

## First five
1. [P1] Mesas: the search missed accents, claimed "Todos os convidados têm mesa!" when it found nobody, listed who declined, and on phones put 39 guests above the tables.
2. [P1] Pendente and Recusado were nearly the same red; Recusado was under 3.1:1 in dark mode.
3. [P1] The guest table was wider than its box, cutting off its actions.
4. [P1] Failed sends had no link from the overview, and their list was off-screen on phones.
5. [P1] The guest card on phones had eight controls, with delete about 7px from "Ver convite".

## Then
- Both the table and the cards were drawn at every width (about 6,100 elements).
- Totals repeated on the overview; countdown last on phones.
- The couple's order differed between the title and the dashboard.
- No way to set the answer in the guest drawer; see-through selection bar; tabs and menu without arrow keys.
- One page title for the whole dashboard, no h1, search boxes and checkboxes without names.
- "Salvar", "Excluir", "Status", "RSVP" and other mixed words; text under 12px; low-contrast details.

All addressed in the change that carries this file.
