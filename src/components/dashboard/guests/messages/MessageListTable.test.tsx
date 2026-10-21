import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MessageListTable from "./MessageListTable";
import type { Guest } from "@/lib/invitations";

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return { id: "g1", name: "Ana", slug: "ana", phone: "841234567", status: "PENDING", count: 1, invitationId: "inv1", ...overrides } as Guest;
}

describe("<MessageListTable />", () => {
  it("toggles a single row's checkbox", async () => {
    const onToggle = vi.fn();
    const user = userEvent.setup();
    const guests = [makeGuest({ id: "1", name: "Ana" })];
    render(
      <MessageListTable eventSlug="sabado" guests={guests} selectedIds={[]} isAllSelected={false} onToggle={onToggle} onToggleAll={vi.fn()} onSend={vi.fn()} />
    );
    const checkboxes = screen.getAllByRole("checkbox");
    await user.click(checkboxes[1]); // [0] is the header select-all
    expect(onToggle).toHaveBeenCalledWith("1");
  });

  it("calls onToggleAll from the header checkbox", async () => {
    const onToggleAll = vi.fn();
    const user = userEvent.setup();
    render(
      <MessageListTable eventSlug="sabado" guests={[makeGuest()]} selectedIds={[]} isAllSelected={false} onToggle={vi.fn()} onToggleAll={onToggleAll} onSend={vi.fn()} />
    );
    await user.click(screen.getAllByRole("checkbox")[0]);
    expect(onToggleAll).toHaveBeenCalled();
  });

  it("calls onSend with the guest when the row's send button is clicked", async () => {
    const onSend = vi.fn();
    const user = userEvent.setup();
    const guest = makeGuest({ id: "1", name: "Ana" });
    render(
      <MessageListTable eventSlug="sabado" guests={[guest]} selectedIds={[]} isAllSelected={false} onToggle={vi.fn()} onToggleAll={vi.fn()} onSend={onSend} />
    );
    await user.click(screen.getByText("Enviar"));
    expect(onSend).toHaveBeenCalledWith(guest);
  });

  it("flags a guest with no phone", () => {
    render(
      <MessageListTable eventSlug="sabado" guests={[makeGuest({ phone: undefined })]} selectedIds={[]} isAllSelected={false} onToggle={vi.fn()} onToggleAll={vi.fn()} onSend={vi.fn()} />
    );
    expect(screen.getByText(/Sem contacto/)).toBeInTheDocument();
  });

  it("offers to resend to a guest whose last message failed", async () => {
    const onSend = vi.fn();
    const user = userEvent.setup();
    const guest = makeGuest({ lastMessageStatus: "FAILED", lastMessageChannel: "WHATSAPP", lastMessageAt: "2026-10-01T10:00:00Z" } as Partial<Guest>);
    render(
      <MessageListTable eventSlug="sabado" guests={[guest]} selectedIds={[]} isAllSelected={false} onToggle={vi.fn()} onToggleAll={vi.fn()} onSend={onSend} />
    );
    expect(screen.queryByText("Enviar")).not.toBeInTheDocument();
    await user.click(screen.getByText("Reenviar"));
    expect(onSend).toHaveBeenCalledWith(guest);
  });
});
