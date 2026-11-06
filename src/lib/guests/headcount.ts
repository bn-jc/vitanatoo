import { peopleComing } from "./attending";

/**
 * People per RSVP status — the sum of each guest entry's `count` (an entry
 * can be a couple or a family; fewer when they confirmed for fewer, see
 * src/lib/guests/attending.ts), not the number of entries. The one place the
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

export function countPeople(guests: Iterable<{ status: string; count: number; attendingCount?: number | null }>): Headcount {
  const h: Headcount = { total: 0, confirmed: 0, pending: 0, declined: 0 };
  for (const g of guests) {
    h.total += g.count;
    if (g.status === "CONFIRMED") {
      // A guest who confirmed for fewer than invited: the rest aren't
      // coming, so they count as declined and the four numbers still add up.
      const coming = peopleComing(g);
      h.confirmed += coming;
      h.declined += g.count - coming;
    } else if (g.status === "PENDING") h.pending += g.count;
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
    { label: "Confirmados", value: h.confirmed, color: "hsl(var(--ok))", filter: "CONFIRMED" },
    { label: "Pendentes", value: h.pending, color: "hsl(var(--warn))", filter: "PENDING" },
    { label: "Recusados", value: h.declined, color: "hsl(var(--error))", filter: "DECLINED" },
  ];
}
