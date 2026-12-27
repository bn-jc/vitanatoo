import { describe, it, expect } from "vitest";
import { dayLabel, groupByDay, matchesHistoryFilter, mergeSends, reachedCount, resolvedFailures } from "./messageHistory";
import type { SentMessage } from "@/lib/invitations";

const msg = (o: Partial<SentMessage>) => ({ id: "m", guestId: "g1", status: "SENT", channel: "WHATSAPP", createdAt: "2026-10-06T10:00:00", ...o }) as SentMessage;
const now = new Date("2026-10-06T18:00:00");

describe("dayLabel", () => {
  it("says Hoje / Ontem, else the date (with the year only when it isn't this one)", () => {
    expect(dayLabel(new Date("2026-10-06T08:00:00"), now)).toBe("Hoje");
    expect(dayLabel(new Date("2026-10-05T23:00:00"), now)).toBe("Ontem");
    expect(dayLabel(new Date("2026-10-01T12:00:00"), now)).toMatch(/1 de outubro$/);
    expect(dayLabel(new Date("2025-10-01T12:00:00"), now)).toMatch(/2025/);
  });
});

describe("groupByDay", () => {
  it("puts the newest first, in runs of the same day", () => {
    const groups = groupByDay([msg({ id: "a", createdAt: "2026-10-05T09:00:00" }), msg({ id: "b", createdAt: "2026-10-06T09:00:00" }), msg({ id: "c", createdAt: "2026-10-06T12:00:00" })], now);
    expect(groups.map((g) => [g.label, g.messages.map((m) => m.id)])).toEqual([["Hoje", ["c", "b"]], ["Ontem", ["a"]]]);
  });
});

describe("resolvedFailures", () => {
  it("marks a failure resolved only when the same guest got a message afterwards", () => {
    const set = resolvedFailures([
      msg({ id: "f1", status: "FAILED", createdAt: "2026-10-06T09:00:00" }),
      msg({ id: "s1", createdAt: "2026-10-06T10:00:00" }),
      msg({ id: "f2", guestId: "g2", status: "FAILED", createdAt: "2026-10-06T11:00:00" }),
      msg({ id: "s2", guestId: "g2", createdAt: "2026-10-06T08:00:00" }),
    ]);
    expect([...set]).toEqual(["f1"]);
  });

  it("merges a message to two numbers into one, sent if either got it", () => {
    const at = "2026-10-06T09:00:00.123";
    const merged = mergeSends([
      msg({ id: "b", recipient: "861234567", createdAt: at }),
      msg({ id: "a", recipient: "841234567", status: "FAILED", createdAt: at }),
      msg({ id: "c", guestId: "g2", status: "FAILED", createdAt: at }),
    ]);
    expect(merged.map((m) => [m.id, m.status, m.numbers.length])).toEqual([["a", "SENT", 2], ["c", "FAILED", 1]]);
    expect(merged.map(reachedCount)).toEqual([1, 0]);
    expect(merged.filter((m) => matchesHistoryFilter(m, "FAILED"))).toHaveLength(2);
  });
});
