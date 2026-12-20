import { describe, it, expect } from "vitest";
import { countdownLabel, daysUntil, greeting, sortInvitations, summaryLine } from "./dashboard-home";

const now = new Date(2026, 11, 20, 9, 30);

describe("dashboard home", () => {
  it("greets by the hour", () => {
    expect(greeting(new Date(2026, 0, 1, 8))).toBe("Bom dia");
    expect(greeting(new Date(2026, 0, 1, 15))).toBe("Boa tarde");
    expect(greeting(new Date(2026, 0, 1, 22))).toBe("Boa noite");
    expect(greeting(new Date(2026, 0, 1, 2))).toBe("Boa noite");
  });

  it("counts whole days to the event, whatever its time", () => {
    expect(daysUntil(new Date(2026, 11, 28, 23).toISOString(), now)).toBe(8);
    expect(daysUntil(new Date(2026, 11, 20, 6).toISOString(), now)).toBe(0);
    expect(daysUntil(new Date(2026, 11, 17).toISOString(), now)).toBe(-3);
    expect(daysUntil(null, now)).toBeNull();
    expect(daysUntil("not a date", now)).toBeNull();
  });

  it("says how long until it, or since", () => {
    expect(countdownLabel(8)).toBe("Faltam 8 dias");
    expect(countdownLabel(1)).toBe("Amanhã");
    expect(countdownLabel(0)).toBe("É hoje");
    expect(countdownLabel(-1)).toBe("Foi ontem");
    expect(countdownLabel(-3)).toBe("Foi há 3 dias");
    expect(countdownLabel(null)).toBeNull();
  });

  it("sums up the invitations and the next date", () => {
    const d = (n: number) => new Date(2026, 11, 20 + n, 15).toISOString();
    expect(summaryLine([d(26), d(8), d(-4)], now)).toBe("Tem 3 convites. O próximo é daqui a 8 dias.");
    expect(summaryLine([d(0)], now)).toBe("Tem 1 convite. O dia é hoje.");
    expect(summaryLine([d(-10)], now)).toBe("Tem 1 convite.");
  });
});

describe("sortInvitations", () => {
  const d = (n: number) => new Date(2026, 11, 20 + n, 15).toISOString();
  const list = [
    { id: "past", name: "Casamento", eventDate: d(-5), createdAt: "2026-01-01" },
    { id: "far", name: "Domingo", eventDate: d(27), createdAt: "2026-12-10" },
    { id: "soon", name: "ayla", eventDate: d(8), createdAt: "2026-11-01" },
    { id: "undated", name: "Batizado", eventDate: null, createdAt: "2026-12-15" },
  ];
  const ids = (sort: "date" | "recent" | "name") => sortInvitations(list, sort, (i) => i.name, now).map((i) => i.id);

  it("by date: coming ones soonest first, then past, then undated", () => {
    expect(ids("date")).toEqual(["soon", "far", "past", "undated"]);
  });
  it("by most recently created", () => {
    expect(ids("recent")).toEqual(["undated", "far", "soon", "past"]);
  });
  it("by name, ignoring case", () => {
    expect(ids("name")).toEqual(["soon", "undated", "past", "far"]);
  });
});
