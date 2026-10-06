import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import InvitationHeader from "./InvitationNav";

const inv = { groomName: "João", brideName: "Maria", nameOrder: null };

describe("<InvitationHeader />", () => {
  it("offers the same five places in the header and the phone's bottom bar", () => {
    render(<InvitationHeader id="inv1" inv={inv} active="guests" />);
    const navs = screen.getAllByRole("navigation", { name: "Convite" });
    expect(navs).toHaveLength(2);
    for (const nav of navs) {
      expect(within(nav).getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual([
        "/dashboard/inv1",
        "/dashboard/inv1/guests",
        "/dashboard/inv1/guests?section=broadcast",
        "/dashboard/inv1/messages",
        "/dashboard/inv1/settings",
      ]);
      expect(within(nav).getByRole("link", { current: "page" })).toHaveTextContent("Convidados");
    }
  });

  it("goes back to all invitations, and shows the page's own actions", () => {
    render(<InvitationHeader id="inv1" inv={inv} active="home" actions={<button type="button">Publicar</button>} />);
    expect(screen.getByRole("link", { name: "Os seus convites" })).toHaveAttribute("href", "/dashboard");
    expect(screen.getByRole("button", { name: "Publicar" })).toBeInTheDocument();
  });

  it("lets the page step in before leaving (e.g. to save)", async () => {
    const onNavigate = vi.fn((e: React.MouseEvent) => e.preventDefault());
    const user = userEvent.setup();
    render(<InvitationHeader id="inv1" inv={inv} active="edit" onNavigate={onNavigate} />);
    await user.click(screen.getAllByRole("link", { name: /Mural/ })[0]);
    expect(onNavigate).toHaveBeenCalledWith(expect.anything(), "/dashboard/inv1/messages");
  });
});
