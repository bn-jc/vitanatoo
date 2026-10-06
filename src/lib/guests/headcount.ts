/**
 * People per RSVP status — the sum of each guest entry's `count` (an entry
 * can be a couple or a family), not the number of entries. The one place the
 * dashboard overview, the guest list, the planning progress card and the
 * invitation list (GET /api/invitations) get their numbers from, so they
 * always agree.
 */
export interface Headcount {
  total: number;
  confirmed: number;
  pending: number;
  declined: number;
}

export function countPeople(guests: Iterable<{ status: string; count: number }>): Headcount {
  const h: Headcount = { total: 0, confirmed: 0, pending: 0, declined: 0 };
  for (const g of guests) {
    h.total += g.count;
    if (g.status === "CONFIRMED") h.confirmed += g.count;
    else if (g.status === "PENDING") h.pending += g.count;
    else if (g.status === "DECLINED") h.declined += g.count;
  }
  return h;
}

/** One stat card: a headcount, and the guest-list status filter it opens. */
export interface HeadcountStat {
  label: string;
  value: number;
  color: string;
  filter: "ALL" | "CONFIRMED" | "PENDING" | "DECLINED";
}

/** The four headcount cards (Total, Confirmados, Pendentes, Recusados), shared by the dashboard overview and the guest list. */
export function headcountStats(h: Headcount, totalLabel = "Total"): HeadcountStat[] {
  return [
    { label: totalLabel, value: h.total, color: "hsl(var(--fg))", filter: "ALL" },
    { label: "Confirmados", value: h.confirmed, color: "hsl(145 60% 50%)", filter: "CONFIRMED" },
    { label: "Pendentes", value: h.pending, color: "hsl(45 90% 55%)", filter: "PENDING" },
    { label: "Recusados", value: h.declined, color: "hsl(0 80% 60%)", filter: "DECLINED" },
  ];
}
