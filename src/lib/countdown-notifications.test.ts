import { describe, it, expect } from "vitest";
import { buildCountdownMessage, computeDaysRemaining, DEFAULT_COUNTDOWN_TEMPLATE } from "./countdown-notifications";

describe("computeDaysRemaining", () => {
  it("counts whole UTC calendar days, ignoring same-day time-of-day differences", () => {
    expect(computeDaysRemaining(new Date("2026-12-31T18:00:00Z"), new Date("2026-12-01T09:00:00Z"))).toBe(30);
    expect(computeDaysRemaining(new Date("2026-12-01T18:00:00Z"), new Date("2026-12-01T09:00:00Z"))).toBe(0);
    expect(computeDaysRemaining(new Date("2026-12-02T00:30:00Z"), new Date("2026-12-01T23:30:00Z"))).toBe(1);
  });
});

describe("buildCountdownMessage", () => {
  const base = { brideName: "Ana", groomName: "Bruno", eventDate: new Date("2026-12-31T18:00:00Z") };

  it("uses the default template with a plural days phrase", () => {
    const message = buildCountdownMessage({ ...base, daysRemaining: 30 });
    expect(message).toContain("faltam apenas 30 dias para o nosso grande dia");
    expect(message).toContain("minha esposa");
  });

  it("uses the singular phrase for exactly one day left", () => {
    const message = buildCountdownMessage({ ...base, daysRemaining: 1 });
    expect(message).toContain("falta apenas 1 dia para o nosso grande dia");
  });

  it("switches to the day-of phrase once daysRemaining reaches zero", () => {
    const message = buildCountdownMessage({ ...base, daysRemaining: 0 });
    expect(message).toContain("é hoje o nosso grande dia");
  });

  it("substitutes a custom template's placeholders", () => {
    const message = buildCountdownMessage({
      ...base,
      daysRemaining: 5,
      template: "{{casal}}: {{dias}} ({{data}})",
    });
    expect(message).toBe("Bruno & Ana: faltam apenas 5 dias para o nosso grande dia (Quinta-feira, 31 de Dezembro de 2026)");
  });

  it("falls back to the default template for a blank custom template", () => {
    const message = buildCountdownMessage({ ...base, daysRemaining: 5, template: "   " });
    expect(message).toBe(buildCountdownMessage({ ...base, daysRemaining: 5, template: DEFAULT_COUNTDOWN_TEMPLATE }));
  });
});
