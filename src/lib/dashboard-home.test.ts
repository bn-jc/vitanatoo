import { describe, it, expect } from "vitest";
import { countdownLabel, daysUntil, greeting, summaryLine } from "./dashboard-home";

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
