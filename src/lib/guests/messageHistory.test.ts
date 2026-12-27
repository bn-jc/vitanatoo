import { describe, it, expect } from "vitest";
import { dayLabel, groupByDay, resolvedFailures } from "./messageHistory";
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
    expect([...set]).toEqual([["f1", "later"]]);
  });

  it("knows a message that failed at one number but reached the guest's other one", () => {
    const at = "2026-10-06T09:00:00.123";
    const set = resolvedFailures([
      msg({ id: "s1", createdAt: at }),
      msg({ id: "f1", status: "FAILED", createdAt: at }),
      msg({ id: "f2", guestId: "g2", status: "FAILED", createdAt: at }),
    ]);
    expect([...set]).toEqual([["f1", "other-number"]]);
  });
});
