import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import type { Guest, Invitation } from "@/lib/invitations";
import AutoThankYouNotice from "./AutoThankYouNotice";

const inv = (overrides: Partial<Invitation> = {}) =>
  ({ id: "inv1", eventDate: "2026-06-20T15:00:00.000Z", thankYouEnabled: true, thankYouDaysAfter: 1, ...overrides }) as Invitation;

const guests = [
  { id: "g1", status: "CONFIRMED", phone: "841234567", thankYouNotifiedAt: "2026-06-21T08:00:00Z" },
  { id: "g2", status: "CONFIRMED", phone: "841234568", thankYouNotifiedAt: "2026-06-21T08:00:00Z" },
  { id: "g3", status: "CONFIRMED", phone: "841234569", thankYouNotifiedAt: null },
  { id: "g4", status: "CONFIRMED", phone: null, thankYouNotifiedAt: null },
  { id: "g5", status: "DECLINED", phone: "841234560", thankYouNotifiedAt: null },
] as Guest[];

function renderAt(now: string, invitation: Invitation, onSend?: (pending: Guest[]) => void) {
  vi.setSystemTime(new Date(now));
  render(<AutoThankYouNotice inv={invitation} guests={guests} onSend={onSend} />);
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

  it("shows the send day before the wedding", () => {
    renderAt("2026-06-10T12:00:00Z", inv());
    expect(screen.getByRole("note")).toHaveTextContent("a 21/06, os convidados confirmados com telefone");
  });

  it("counts guests already thanked while sending", () => {
    renderAt("2026-06-22T12:00:00Z", inv());
    expect(screen.getByRole("note")).toHaveTextContent("já chegou a 2 convidados");
  });

  it("offers to send it now, from the wedding day on, to confirmed guests with a phone not yet thanked", () => {
    const onSend = vi.fn();
    renderAt("2026-06-20T18:00:00Z", inv({ thankYouEnabled: false }), onSend);
    expect(screen.getByRole("note")).toHaveTextContent("Ainda falta 1 convidado confirmado com telefone.");
    fireEvent.click(screen.getByRole("button", { name: /Enviar agora a 1 convidado/ }));
    expect(onSend).toHaveBeenCalledWith([guests[2]]);
  });

  it("doesn't offer it before the wedding day, or once everyone was thanked", () => {
    renderAt("2026-06-19T18:00:00Z", inv(), vi.fn());
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("summarises once the sending window is over", () => {
    renderAt("2026-07-20T12:00:00Z", inv());
    expect(screen.getByRole("note")).toHaveTextContent("foi enviado a partir de 21/06 a 2 convidados");
  });
});
