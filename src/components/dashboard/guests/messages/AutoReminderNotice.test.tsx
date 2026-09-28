import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { Invitation } from "@/lib/invitations";
import AutoReminderNotice from "./AutoReminderNotice";

const inv = (overrides: Partial<Invitation> = {}) => ({ id: "inv1", ...overrides }) as Invitation;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-06-10T12:00:00Z"));
});
afterEach(() => vi.useRealTimers());

describe("<AutoReminderNotice />", () => {
  it("links to Settings when the automatic reminder is off", () => {
    render(<AutoReminderNotice inv={inv({ rsvpReminderEnabled: false })} />);
    expect(screen.getByRole("note")).toHaveTextContent("desativado");
    expect(screen.getByRole("link", { name: /Ativar nas Definições/ })).toHaveAttribute("href", "/dashboard/inv1/settings");
  });

  it("asks for a deadline when enabled without one", () => {
    render(<AutoReminderNotice inv={inv({ rsvpReminderEnabled: true })} />);
    expect(screen.getByRole("note")).toHaveTextContent("não há prazo de confirmação");
    expect(screen.getByRole("link", { name: /Definir prazo/ })).toHaveAttribute("href", "/dashboard/inv1/settings");
  });

  it("shows the upcoming send day", () => {
    render(<AutoReminderNotice inv={inv({ rsvpReminderEnabled: true, rsvpDeadlineDate: "2026-06-18T00:00:00.000Z" })} />);
    expect(screen.getByRole("note")).toHaveTextContent("a 15/06 (3 dias antes do prazo)");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("says it goes out today on the trigger day", () => {
    render(<AutoReminderNotice inv={inv({ rsvpReminderEnabled: true, rsvpDeadlineDate: "2026-06-13T00:00:00.000Z" })} />);
    expect(screen.getByRole("note")).toHaveTextContent("enviado hoje");
  });

  it("says it already went out once the day has passed", () => {
    render(<AutoReminderNotice inv={inv({ rsvpReminderEnabled: true, rsvpDeadlineDate: "2026-06-12T00:00:00.000Z" })} />);
    expect(screen.getByRole("note")).toHaveTextContent("já foi enviado a 09/06");
  });
});
