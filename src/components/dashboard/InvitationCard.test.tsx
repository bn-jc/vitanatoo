import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import InvitationCard from "./InvitationCard";
import type { Invitation, Guest } from "@/lib/invitations";

function makeInvitation(overrides: Partial<Invitation> = {}): Invitation {
  return {
    id: "inv1",
    brideName: "Ana",
    groomName: "Bruno",
    templateId: "onyx",
    isPaid: true,
    status: "PUBLISHED",
    ...overrides,
  } as Invitation;
}

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return { id: "g1", name: "Convidado", phone: "841234567", status: "PENDING", count: 1, invitationId: "inv1", ...overrides } as Guest;
}

describe("<InvitationCard />", () => {
  it("shows the couple's names and formatted event date", () => {
    render(<InvitationCard inv={makeInvitation({ eventDate: "2026-12-25T18:00:00.000Z" })} guests={[]} onDelete={vi.fn()} />);
    expect(screen.getByText("Ana & Bruno")).toBeInTheDocument();
    expect(screen.getByText("25 Dez. 2026")).toBeInTheDocument();
  });

  it("shows a placeholder when there is no event date yet", () => {
    render(<InvitationCard inv={makeInvitation({ eventDate: undefined })} guests={[]} onDelete={vi.fn()} />);
    expect(screen.getByText("Data a definir")).toBeInTheDocument();
  });

  it("shows the confirmation progress only when there are guests", () => {
    const { rerender } = render(<InvitationCard inv={makeInvitation()} guests={[]} onDelete={vi.fn()} />);
    expect(screen.queryByText("Confirmações")).not.toBeInTheDocument();

    rerender(<InvitationCard inv={makeInvitation()} guests={[makeGuest({ status: "CONFIRMED", count: 2 }), makeGuest({ id: "g2", count: 1 })]} onDelete={vi.fn()} />);
    expect(screen.getByText("Confirmações")).toBeInTheDocument();
    expect(screen.getByText("2/3")).toBeInTheDocument();
  });

  it("shows a 'Trial' badge during an active grace period, 'Pendente' otherwise, while unpaid", () => {
    const { rerender } = render(
      <InvitationCard inv={makeInvitation({ isPaid: false, gracePeriodInfo: { isActive: true, remainingMs: 1000, gracePeriodHours: 24 } })} guests={[]} onDelete={vi.fn()} />
    );
    expect(screen.getByText("Trial")).toBeInTheDocument();

    rerender(
      <InvitationCard inv={makeInvitation({ isPaid: false, gracePeriodInfo: { isActive: false, remainingMs: 0, gracePeriodHours: 24 } })} guests={[]} onDelete={vi.fn()} />
    );
    expect(screen.getByText("Pendente")).toBeInTheDocument();
  });

  it("shows Publicado/Rascunho according to status", () => {
    const { rerender } = render(<InvitationCard inv={makeInvitation({ status: "PUBLISHED" })} guests={[]} onDelete={vi.fn()} />);
    expect(screen.getByText("Publicado")).toBeInTheDocument();
    rerender(<InvitationCard inv={makeInvitation({ status: "DRAFT" })} guests={[]} onDelete={vi.fn()} />);
    expect(screen.getByText("Rascunho")).toBeInTheDocument();
  });

  it("shows a pending-payment notice with the formatted amount", () => {
    render(<InvitationCard inv={makeInvitation({ isPaid: false, payment: { status: "PENDING", amount: 90000 } })} guests={[]} onDelete={vi.fn()} />);
    expect(screen.getByText(/Pagamento em verificação \(900\.00 MT\)/)).toBeInTheDocument();
  });

  it("shows a rejected-payment notice with the admin note and a retry link", () => {
    render(
      <InvitationCard
        inv={makeInvitation({ isPaid: false, payment: { status: "REJECTED", amount: 50000, adminNote: "Referência inválida" } })}
        guests={[]}
        onDelete={vi.fn()}
      />
    );
    expect(screen.getByText("Pagamento Rejeitado")).toBeInTheDocument();
    expect(screen.getByText(/Referência inválida/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tentar Novamente" })).toHaveAttribute("href", "/dashboard/inv1/upgrade");
  });

  it("shows an 'Activar Convite' prompt only when unpaid with no active grace period or pending/rejected payment", () => {
    render(<InvitationCard inv={makeInvitation({ isPaid: false, gracePeriodInfo: { isActive: false, remainingMs: 0, gracePeriodHours: 24 } })} guests={[]} onDelete={vi.fn()} />);
    expect(screen.getByText("Activar Convite")).toBeInTheDocument();
  });

  it("hides the 'Activar Convite' prompt when a payment is already pending", () => {
    render(<InvitationCard inv={makeInvitation({ isPaid: false, payment: { status: "PENDING", amount: 50000 }, gracePeriodInfo: { isActive: false, remainingMs: 0, gracePeriodHours: 24 } })} guests={[]} onDelete={vi.fn()} />);
    expect(screen.queryByText("Activar Convite")).not.toBeInTheDocument();
  });

  it("links 'Gerir' to the dashboard route for this invitation", () => {
    render(<InvitationCard inv={makeInvitation()} guests={[]} onDelete={vi.fn()} />);
    expect(screen.getByRole("link", { name: /Gerir/ })).toHaveAttribute("href", "/dashboard/inv1");
  });

  it("shows the receipt button only when paid", () => {
    const { rerender } = render(<InvitationCard inv={makeInvitation({ isPaid: true })} guests={[]} onDelete={vi.fn()} />);
    expect(screen.getByLabelText("Ver recibo de pagamento")).toBeInTheDocument();
    rerender(<InvitationCard inv={makeInvitation({ isPaid: false })} guests={[]} onDelete={vi.fn()} />);
    expect(screen.queryByLabelText("Ver recibo de pagamento")).not.toBeInTheDocument();
  });

  describe("window.open actions", () => {
    let openSpy: ReturnType<typeof vi.fn>;
    beforeEach(() => {
      openSpy = vi.fn();
      vi.stubGlobal("open", openSpy);
    });
    afterEach(() => vi.unstubAllGlobals());

    it("opens the public invitation preview", async () => {
      const user = userEvent.setup();
      render(<InvitationCard inv={makeInvitation()} guests={[]} onDelete={vi.fn()} />);
      await user.click(screen.getByLabelText("Ver convite público"));
      expect(openSpy).toHaveBeenCalledWith("/invite/inv1", "_blank");
    });

    it("opens the payment receipt", async () => {
      const user = userEvent.setup();
      render(<InvitationCard inv={makeInvitation({ isPaid: true })} guests={[]} onDelete={vi.fn()} />);
      await user.click(screen.getByLabelText("Ver recibo de pagamento"));
      expect(openSpy).toHaveBeenCalledWith("/dashboard/receipt/inv1", "_blank");
    });
  });

  it("calls onDelete when the delete button is clicked", async () => {
    const onDelete = vi.fn();
    const user = userEvent.setup();
    render(<InvitationCard inv={makeInvitation()} guests={[]} onDelete={onDelete} />);
    await user.click(screen.getByLabelText("Eliminar convite"));
    expect(onDelete).toHaveBeenCalled();
  });
});
