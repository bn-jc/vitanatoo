/** Small pieces of the owner's dashboard home (src/app/dashboard/page.tsx). */

/** "Bom dia", "Boa tarde" or "Boa noite", by the hour. */
export function greeting(now: Date = new Date()): string {
  const h = now.getHours();
  if (h >= 5 && h < 12) return "Bom dia";
  if (h >= 12 && h < 19) return "Boa tarde";
  return "Boa noite";
}

/** Whole calendar days from today to the event (negative once it's past); null without a date. */
export function daysUntil(eventDate: string | null | undefined, now: Date = new Date()): number | null {
  if (!eventDate) return null;
  const d = new Date(eventDate);
  if (Number.isNaN(d.getTime())) return null;
  const day = (x: Date) => Date.UTC(x.getFullYear(), x.getMonth(), x.getDate());
  return Math.round((day(d) - day(now)) / 86_400_000);
}

/** "Faltam 12 dias", "Amanhã", "É hoje", "Foi ontem", "Foi há 3 dias"; null without a date. */
export function countdownLabel(days: number | null): string | null {
  if (days === null) return null;
  if (days > 1) return `Faltam ${days} dias`;
  if (days === 1) return "Amanhã";
  if (days === 0) return "É hoje";
  if (days === -1) return "Foi ontem";
  return `Foi há ${-days} dias`;
}

/** The line under the greeting: how many invitations, and when the next one is. */
export function summaryLine(dates: (string | null | undefined)[], now: Date = new Date()): string {
  const count = dates.length === 1 ? "1 convite" : `${dates.length} convites`;
  const upcoming = dates.map((d) => daysUntil(d, now)).filter((d): d is number => d !== null && d >= 0).sort((a, b) => a - b);
  if (upcoming.length === 0) return `Tem ${count}.`;
  const next = upcoming[0];
  const when = next === 0 ? "é hoje" : next === 1 ? "é amanhã" : `é daqui a ${next} dias`;
  return `Tem ${count}. ${dates.length === 1 ? "O dia" : "O próximo"} ${when}.`;
}

/** How the owner lists their invitations on the dashboard home: big cards or compact rows. */
export type HomeView = "cards" | "list";
/** Their order: by the event's date (coming ones first), newest created first, or by name. */
export type HomeSort = "date" | "recent" | "name";

export const HOME_SORT_LABELS: Record<HomeSort, string> = {
  date: "Data do evento",
  recent: "Criados recentemente",
  name: "Nome",
};

export function isHomeView(v: unknown): v is HomeView {
  return v === "cards" || v === "list";
}
export function isHomeSort(v: unknown): v is HomeSort {
  return v === "date" || v === "recent" || v === "name";
}

/**
 * The invitations in the chosen order. "date": the coming ones first,
 * soonest first, then those already past, latest first, then undated.
 */
export function sortInvitations<T extends { eventDate?: string | null; createdAt?: string | null }>(
  list: T[],
  sort: HomeSort,
  nameOf: (item: T) => string,
  now: Date = new Date(),
): T[] {
  const out = [...list];
  if (sort === "name") return out.sort((a, b) => nameOf(a).localeCompare(nameOf(b), "pt", { sensitivity: "base" }));
  if (sort === "recent") return out.sort((a, b) => (Date.parse(b.createdAt ?? "") || 0) - (Date.parse(a.createdAt ?? "") || 0));
  return out.sort((a, b) => {
    const da = daysUntil(a.eventDate, now), db = daysUntil(b.eventDate, now);
    if (da === null || db === null) return da === null ? (db === null ? 0 : 1) : -1;
    if ((da >= 0) !== (db >= 0)) return da >= 0 ? -1 : 1;
    return da >= 0 ? da - db : db - da;
  });
}
