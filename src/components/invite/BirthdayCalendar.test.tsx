import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import BirthdayCalendar from "./BirthdayCalendar";

const c = { primary: "#2F64A0", secondary: "#E0A526", bg: "#F6F9FD", card: "#FFFFFF", text: "#1E2A38", muted: "#556375" };
const f = { heading: "Playfair Display", body: "Outfit" };
const look = { regal: false, allGold: false, confetti: true };

describe("BirthdayCalendar", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 21, 10, 0));
  });
  afterEach(() => vi.useRealTimers());

  it("says the countdown as one sentence, and the full date, for screen readers", () => {
    render(<BirthdayCalendar date={new Date(2027, 0, 9, 15, 0).toISOString()} c={c} f={f} look={look} honoree="Ayla" />);
    expect(screen.getByText("Faltam 19 dias para a celebração")).toBeTruthy();
    expect(screen.getByText("sábado, 9 de janeiro de 2027, às 15:00")).toBeTruthy();
    expect(screen.getByRole("cell", { name: /^9\s*, dia da festa$/ })).toBeTruthy();
  });

  it("names the birthday person on the day itself", () => {
    render(<BirthdayCalendar date={new Date(2026, 11, 21, 15, 0).toISOString()} c={c} f={f} look={look} honoree="Ayla" />);
    expect(screen.getByText("É hoje! Parabéns, Ayla!")).toBeTruthy();
    expect(screen.getByText("Parabéns, Ayla!")).toBeTruthy();
  });

  it("says when the celebration was once it has passed, instead of an empty space", () => {
    render(<BirthdayCalendar date={new Date(2026, 11, 18, 15, 0).toISOString()} c={c} f={f} look={look} honoree="Ayla" />);
    expect(screen.getAllByText("A celebração foi a 18 de dezembro.").length).toBeGreaterThan(0);
  });

  it("leaves the time out when the date has none", () => {
    render(<BirthdayCalendar date={new Date(2027, 0, 9).toISOString()} c={c} f={f} look={look} />);
    expect(screen.getByText("sábado, 9 de janeiro de 2027")).toBeTruthy();
  });
});
