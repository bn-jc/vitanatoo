/**
 * The guest's table drawn from above (Invitation.showSeatMap, see
 * src/components/invite/SeatMap.tsx): one chair per seat, theirs highlighted.
 * The app seats guests at a table, not in a particular chair, so the guest's
 * chairs are simply drawn together at the top, then the rest of the people
 * at that table, then the free ones.
 */

export type SeatKind = "mine" | "taken" | "free";

export interface Seat {
  kind: SeatKind;
  /** Centre, as a fraction of the drawing's width/height (0–1). */
  x: number;
  y: number;
}

/** Most chairs drawn around one table; a bigger party/table still gets a picture, just not one chair each. */
export const MAX_SEATS = 24;

/**
 * Chairs for a table of `capacity` with `seated` people in it, `mine` of
 * them this guest's party. An over-full table gets a chair per person
 * rather than leaving anyone out.
 */
export function layoutSeats(capacity: number, seated: number, mine: number): Seat[] {
  const own = Math.max(0, Math.floor(mine));
  const total = Math.min(MAX_SEATS, Math.max(Math.floor(capacity) || 0, Math.floor(seated) || 0, own, 1));
  const ownDrawn = Math.min(own, total);
  // `seated` normally includes this guest's party already; count only the others.
  const others = Math.min(total - ownDrawn, Math.max(0, Math.floor(seated) - own));
  const kinds: SeatKind[] = [
    ...Array<SeatKind>(ownDrawn).fill("mine"),
    ...Array<SeatKind>(others).fill("taken"),
  ];
  while (kinds.length < total) kinds.push("free");

  // Centre the guest's chairs on the top of the table (12 o'clock).
  const step = (2 * Math.PI) / total;
  const start = -Math.PI / 2 - ((ownDrawn - 1) * step) / 2;
  return kinds.map((kind, i) => {
    const a = start + i * step;
    return { kind, x: 0.5 + 0.4 * Math.cos(a), y: 0.5 + 0.4 * Math.sin(a) };
  });
}

/** "3 lugares guardados para vós" / "1 lugar guardado para si". */
export function seatsCaption(mine: number): string {
  return mine === 1 ? "1 lugar guardado para si" : `${mine} lugares guardados para vós`;
}
