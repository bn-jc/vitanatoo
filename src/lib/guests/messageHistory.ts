import type { SentMessage } from "@/lib/invitations";

export type HistoryFilter = "ALL" | "FAILED" | "WHATSAPP" | "MANUAL";

export function matchesHistoryFilter(m: HistoryMessage, filter: HistoryFilter): boolean {
  if (filter === "FAILED") return reachedCount(m) < m.numbers.length; // at any number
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
export function groupByDay<M extends SentMessage>(messages: M[], now = new Date()): { label: string; messages: M[] }[] {
  const sorted = [...messages].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const groups: { key: string; label: string; messages: M[] }[] = [];
  for (const m of sorted) {
    const d = new Date(m.createdAt);
    const key = dayKey(d);
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.messages.push(m);
    else groups.push({ key, label: dayLabel(d, now), messages: [m] });
  }
  return groups.map(({ label, messages }) => ({ label, messages }));
}

/** A message in the history: once, however many of the guest's numbers it went to. */
export interface HistoryMessage extends SentMessage {
  numbers: { recipient: string; status: SentMessage["status"] }[];
}

/**
 * One entry per message: the rows of one sent to both a guest's numbers
 * (they share their createdAt, see sentMessageRows()) become one, sent if
 * either number got it.
 */
export function mergeSends(messages: SentMessage[]): HistoryMessage[] {
  const merged = new Map<string, HistoryMessage>();
  for (const m of messages) {
    const key = m.channel === "WHATSAPP" ? `${m.guestId}|${new Date(m.createdAt).getTime()}` : m.id;
    const number = { recipient: m.recipient, status: m.status };
    const seen = merged.get(key);
    if (!seen) merged.set(key, { ...m, numbers: [number] });
    else {
      seen.numbers.push(number);
      if (m.status === "SENT") seen.status = "SENT";
      if (m.id < seen.id) seen.id = m.id; // the same id whatever order the rows come in
    }
  }
  return [...merged.values()];
}

/** How many of its numbers a message reached. */
export function reachedCount(m: HistoryMessage): number {
  return m.numbers.filter((n) => n.status === "SENT").length;
}

/**
 * Ids of failed messages whose guest was successfully reached afterwards,
 * so the history doesn't keep asking to retry them.
 */
export function resolvedFailures(messages: SentMessage[]): Set<string> {
  const lastSuccess = new Map<string, number>();
  for (const m of messages) {
    if (m.status !== "SENT") continue;
    const t = new Date(m.createdAt).getTime();
    if (t > (lastSuccess.get(m.guestId) ?? -Infinity)) lastSuccess.set(m.guestId, t);
  }
  const resolved = new Set<string>();
  for (const m of messages) {
    if (m.status === "FAILED" && (lastSuccess.get(m.guestId) ?? -Infinity) > new Date(m.createdAt).getTime()) resolved.add(m.id);
  }
  return resolved;
}
