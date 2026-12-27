import type { SentMessage } from "@/lib/invitations";

export type HistoryFilter = "ALL" | "FAILED" | "WHATSAPP" | "MANUAL";

export function matchesHistoryFilter(m: SentMessage, filter: HistoryFilter): boolean {
  if (filter === "FAILED") return m.status === "FAILED";
  if (filter === "WHATSAPP") return m.channel === "WHATSAPP" && m.status === "SENT";
  if (filter === "MANUAL") return m.channel === "MANUAL";
  return true;
}

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

/** "Hoje", "Ontem", or e.g. "segunda-feira, 5 de outubro" (with the year when it isn't this one). */
export function dayLabel(date: Date, now = new Date()): string {
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (dayKey(date) === dayKey(now)) return "Hoje";
  if (dayKey(date) === dayKey(yesterday)) return "Ontem";
  return date.toLocaleDateString("pt-PT", {
    weekday: "long",
    day: "numeric",
    month: "long",
    ...(date.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}),
  });
}

/** Newest first, in runs of the same calendar day. */
export function groupByDay(messages: SentMessage[], now = new Date()): { label: string; messages: SentMessage[] }[] {
  const sorted = [...messages].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const groups: { key: string; label: string; messages: SentMessage[] }[] = [];
  for (const m of sorted) {
    const d = new Date(m.createdAt);
    const key = dayKey(d);
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.messages.push(m);
    else groups.push({ key, label: dayLabel(d, now), messages: [m] });
  }
  return groups.map(({ label, messages }) => ({ label, messages }));
}

/**
 * Failed messages whose guest was reached all the same, so the history
 * doesn't keep asking to retry them: "later" by a message after it, or
 * "other-number" by the same message at the guest's other number (its rows
 * share their createdAt, see sentMessageRows()).
 */
export function resolvedFailures(messages: SentMessage[]): Map<string, "later" | "other-number"> {
  const lastSuccess = new Map<string, number>();
  for (const m of messages) {
    if (m.status !== "SENT") continue;
    const t = new Date(m.createdAt).getTime();
    if (t > (lastSuccess.get(m.guestId) ?? -Infinity)) lastSuccess.set(m.guestId, t);
  }
  const resolved = new Map<string, "later" | "other-number">();
  const at = (m: SentMessage) => `${m.guestId}|${new Date(m.createdAt).getTime()}`;
  const reachedAt = new Set(messages.filter((m) => m.status === "SENT").map(at));
  for (const m of messages) {
    if (m.status !== "FAILED") continue;
    if (reachedAt.has(at(m))) resolved.set(m.id, "other-number");
    else if ((lastSuccess.get(m.guestId) ?? -Infinity) > new Date(m.createdAt).getTime()) resolved.set(m.id, "later");
  }
  return resolved;
}
