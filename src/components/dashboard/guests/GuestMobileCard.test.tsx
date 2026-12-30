import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import GuestMobileCard from "./GuestMobileCard";
import type { Guest, Table } from "@/lib/invitations";

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return { id: "g1", name: "Ana", slug: "ana", phone: "841234567", status: "PENDING", count: 1, invitationId: "inv1", openedCount: 0, ...overrides } as Guest;
}

const tables: Table[] = [{ id: "t1", name: "Mesa 1", invitationId: "inv1", capacity: 8 } as Table];

const baseProps = {
  tables,
  isSelected: false,
  onSelectToggle: vi.fn(),
  onStatusChange: vi.fn(),
  onEdit: vi.fn(),
  onTableChange: vi.fn(),
  onSend: vi.fn(),
};

describe("<GuestMobileCard />", () => {
  it("shows who comes with the guest", () => {
    render(<GuestMobileCard {...baseProps} g={makeGuest({ count: 3, companionNames: JSON.stringify(["Rui", "Sara"]) })} />);
    expect(screen.getByTestId("guest-card-companions")).toHaveTextContent("com Rui e Sara");
  });

  it("renders the guest's name and phone", () => {
    render(<GuestMobileCard {...baseProps} g={makeGuest({ name: "Ana Costa", phone: "841234567" })} />);
    expect(screen.getByText("Ana Costa")).toBeInTheDocument();
    expect(screen.getByText("84 123 4567")).toBeInTheDocument();
  });

  it("shows the guest's group name when they have one", () => {
    render(<GuestMobileCard {...baseProps} g={makeGuest()} groupName="Amigos do Noivo" />);
    expect(screen.getByTitle("Grupo: Amigos do Noivo")).toHaveTextContent("Amigos do Noivo");
  });

  it("omits the phone line entirely when the guest has none", () => {
    render(<GuestMobileCard {...baseProps} g={makeGuest({ phone: undefined })} />);
    expect(screen.queryByText("841234567")).not.toBeInTheDocument();
  });

  it("shows the group badge only when count > 1", () => {
    const { rerender } = render(<GuestMobileCard {...baseProps} g={makeGuest({ count: 1 })} />);
    expect(screen.queryByText(/×1/)).not.toBeInTheDocument();
    rerender(<GuestMobileCard {...baseProps} g={makeGuest({ count: 2 })} />);
    expect(screen.getByText("👥 ×2")).toBeInTheDocument();
  });

  it("calls onEdit when tapping a non-interactive part of the card", async () => {
    const onEdit = vi.fn();
    const user = userEvent.setup();
    render(<GuestMobileCard {...baseProps} onEdit={onEdit} g={makeGuest()} />);
    await user.click(screen.getByText("Ana"));
    expect(onEdit).toHaveBeenCalled();
  });

  it("does not call onEdit when tapping the checkbox or Enviar, and has no delete to tap by mistake", async () => {
    const onEdit = vi.fn();
    const onSelectToggle = vi.fn();
    const onSend = vi.fn();
    const user = userEvent.setup();
    render(<GuestMobileCard {...baseProps} onEdit={onEdit} onSelectToggle={onSelectToggle} onSend={onSend} g={makeGuest()} />);

    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Enviar por WhatsApp a Ana" }));

    expect(onEdit).not.toHaveBeenCalled();
    expect(onSelectToggle).toHaveBeenCalled();
    expect(onSend).toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: /Remover/ })).not.toBeInTheDocument();
  });

  it("says when the guest last opened their invitation", () => {
    const lastOpenedAt = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString();
    render(<GuestMobileCard {...baseProps} g={makeGuest({ openedCount: 1, lastOpenedAt })} />);
    expect(screen.getByTestId("guest-card-last-opened")).toHaveTextContent("há 3h");
  });
});
