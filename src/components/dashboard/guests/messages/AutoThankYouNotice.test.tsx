import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { Guest, Invitation } from "@/lib/invitations";
import AutoThankYouNotice from "./AutoThankYouNotice";

const inv = (overrides: Partial<Invitation> = {}) =>
  ({ id: "inv1", eventDate: "2026-06-20T15:00:00.000Z", thankYouEnabled: true, thankYouDaysAfter: 1, ...overrides }) as Invitation;

const guests = [
  { id: "g1", thankYouNotifiedAt: "2026-06-21T08:00:00Z" },
  { id: "g2", thankYouNotifiedAt: "2026-06-21T08:00:00Z" },
  { id: "g3", thankYouNotifiedAt: null },
] as Guest[];

function renderAt(now: string, invitation: Invitation) {
  vi.setSystemTime(new Date(now));
  render(<AutoThankYouNotice inv={invitation} guests={guests} />);
}

beforeEach(() => vi.useFakeTimers({ toFake: ["Date"] }));
afterEach(() => vi.useRealTimers());

describe("<AutoThankYouNotice />", () => {
  it("links to the thank-you settings (Avançado) when it's off", () => {
    renderAt("2026-06-10T12:00:00Z", inv({ thankYouEnabled: false }));
    expect(screen.getByRole("note")).toHaveTextContent("desativado");
    expect(screen.getByRole("link", { name: /Ativar nas Definições/ })).toHaveAttribute("href", "/dashboard/inv1/settings/advanced#thank-you");
  });

  it("asks for a wedding date when there isn't one", () => {
    renderAt("2026-06-10T12:00:00Z", inv({ eventDate: undefined }));
    expect(screen.getByRole("note")).toHaveTextContent("não há data do casamento");
    expect(screen.getByRole("link", { name: /Definir data/ })).toHaveAttribute("href", "/dashboard/inv1/settings");
  });

  it("shows the send day and audience before the wedding", () => {
    renderAt("2026-06-10T12:00:00Z", inv({ thankYouAudience: "RESPONDED" }));
    expect(screen.getByRole("note")).toHaveTextContent("a 21/06, os convidados que responderam com telefone");
  });

  it("counts guests already thanked while sending", () => {
    renderAt("2026-06-22T12:00:00Z", inv());
    expect(screen.getByRole("note")).toHaveTextContent("já chegou a 2 convidados");
  });

  it("summarises once the sending window is over", () => {
    renderAt("2026-07-20T12:00:00Z", inv());
    expect(screen.getByRole("note")).toHaveTextContent("foi enviado a partir de 21/06 a 2 convidados");
  });
});
