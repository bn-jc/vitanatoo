import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import GuestTableRow from "./GuestTableRow";
import type { Guest, Table } from "@/lib/invitations";

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return { id: "g1", name: "Ana", phone: "841234567", status: "PENDING", count: 1, invitationId: "inv1", openedCount: 0, ...overrides } as Guest;
}

const tables: Table[] = [{ id: "t1", name: "Mesa 1", invitationId: "inv1", capacity: 8 } as Table];

const baseProps = {
  invitationId: "inv1",
  isPaid: true,
  testGuestId: undefined,
  tables,
  isSelected: false,
  isCopied: false,
  isShared: false,
  onSelectToggle: vi.fn(),
  onStatusToggle: vi.fn(),
  onDelete: vi.fn(),
  onEdit: vi.fn(),
  onTableChange: vi.fn(),
  onCopyLink: vi.fn(),
  onWhatsAppShare: vi.fn(),
};

function renderRow(props: Partial<React.ComponentProps<typeof GuestTableRow>> = {}) {
  return render(
    <table>
      <tbody>
        <GuestTableRow {...baseProps} g={makeGuest()} {...props} />
      </tbody>
    </table>
  );
}

describe("<GuestTableRow />", () => {
  it("renders the guest's name, phone, and count", () => {
    renderRow({ g: makeGuest({ name: "Ana Costa", phone: "841234567", count: 3 }) });
    expect(screen.getByText("Ana Costa")).toBeInTheDocument();
    expect(screen.getByText("841234567")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("shows a dash for a missing phone", () => {
    renderRow({ g: makeGuest({ phone: undefined }) });
    expect(screen.getByText("—")).toBeInTheDocument();
  });

  it("shows the group badge only when count > 1", () => {
    const { rerender } = renderRow({ g: makeGuest({ count: 1 }) });
    expect(screen.queryByText(/×1/)).not.toBeInTheDocument();
    rerender(
      <table><tbody><GuestTableRow {...baseProps} g={makeGuest({ count: 2 })} /></tbody></table>
    );
    expect(screen.getByText("👥 ×2")).toBeInTheDocument();
  });

  it("shows the 'Teste de Fluxo' badge only for the test guest on an unpaid invitation", () => {
    renderRow({ isPaid: false, testGuestId: "g1", g: makeGuest({ id: "g1" }) });
    expect(screen.getByText("Teste de Fluxo")).toBeInTheDocument();
  });

  it("hides the test-guest badge once the invitation is paid", () => {
    renderRow({ isPaid: true, testGuestId: "g1", g: makeGuest({ id: "g1" }) });
    expect(screen.queryByText("Teste de Fluxo")).not.toBeInTheDocument();
  });

  it("shows the 'Enviado' badge when isShared", () => {
    renderRow({ isShared: true });
    expect(screen.getByText("✓ Enviado")).toBeInTheDocument();
  });

  it("calls onEdit when clicking a non-interactive part of the row", async () => {
    const onEdit = vi.fn();
    const user = userEvent.setup();
    renderRow({ onEdit });
    await user.click(screen.getByText("Ana"));
    expect(onEdit).toHaveBeenCalled();
  });

  it("does not call onEdit when clicking the checkbox, select, or delete button", async () => {
    const onEdit = vi.fn();
    const onSelectToggle = vi.fn();
    const onDelete = vi.fn();
    const user = userEvent.setup();
    renderRow({ onEdit, onSelectToggle, onDelete });

    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("button", { name: "" })); // delete (Trash2 icon only button in this row)

    expect(onEdit).not.toHaveBeenCalled();
    expect(onSelectToggle).toHaveBeenCalled();
    expect(onDelete).toHaveBeenCalled();
  });

  it("calls onStatusToggle when the status badge is clicked", async () => {
    const onStatusToggle = vi.fn();
    const user = userEvent.setup();
    renderRow({ onStatusToggle });
    await user.click(screen.getByText("Pendente"));
    expect(onStatusToggle).toHaveBeenCalled();
  });

  it("calls onTableChange with the selected table id", () => {
    const onTableChange = vi.fn();
    renderRow({ onTableChange });
    const select = screen.getByRole("combobox") as HTMLSelectElement;
    select.value = "t1";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    expect(onTableChange).toHaveBeenCalledWith("t1");
  });
});
