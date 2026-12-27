import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import GuestTableRow from "./GuestTableRow";
import type { Guest, Table } from "@/lib/invitations";

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return { id: "g1", name: "Ana", slug: "ana", phone: "841234567", status: "PENDING", count: 1, invitationId: "inv1", openedCount: 0, ...overrides } as Guest;
}

const tables: Table[] = [{ id: "t1", name: "Mesa 1", invitationId: "inv1", capacity: 8 } as Table];

const baseProps = {
  eventSlug: "sabado",
  tables,
  isSelected: false,
  isCopied: false,
  isShared: false,
  onSelectToggle: vi.fn(),
  onStatusChange: vi.fn(),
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
  it("opens the guest from the keyboard: the name is a button", async () => {
    const onEdit = vi.fn();
    const user = userEvent.setup();
    renderRow({ onEdit });
    const name = screen.getByRole("button", { name: "Editar Ana" });
    name.focus();
    await user.keyboard("{Enter}");
    expect(onEdit).toHaveBeenCalledTimes(1);
  });

  it("names each row's checkbox after its guest", () => {
    renderRow();
    expect(screen.getByRole("checkbox", { name: "Selecionar Ana" })).toBeInTheDocument();
  });

  it("shows who comes with the guest, the first three and how many more", () => {
    renderRow({ g: makeGuest({ count: 6, companionNames: JSON.stringify(["Rui", "Sara", "Tó", "Zé", "Lu"]) }) });
    expect(screen.getByTestId("guest-row-companions")).toHaveTextContent("com Rui, Sara, Tó e mais 2");
  });

  it("shows '3 de 4' when fewer are coming than invited", () => {
    renderRow({ g: makeGuest({ count: 4, attendingCount: 3, status: "CONFIRMED" }) });
    expect(screen.getByText("👥 3 de 4")).toBeInTheDocument();
  });

  it("shows no companions line when none are named", () => {
    renderRow({ g: makeGuest({ count: 3 }) });
    expect(screen.queryByTestId("guest-row-companions")).not.toBeInTheDocument();
  });

  it("renders the guest's name, phone, and group badge", () => {
    renderRow({ g: makeGuest({ name: "Ana Costa", phone: "841234567", count: 3 }) });
    expect(screen.getByText("Ana Costa")).toBeInTheDocument();
    expect(screen.getByText("84 123 4567")).toBeInTheDocument();
    expect(screen.getByText("👥 ×3")).toBeInTheDocument();
  });

  it("shows the guest's group name when they have one", () => {
    renderRow({ groupName: "Família da Noiva" });
    expect(screen.getByText("Família da Noiva")).toBeInTheDocument();
    expect(screen.getByTitle("Grupo: Família da Noiva")).toBeInTheDocument();
  });

  it("shows no group chip for an ungrouped guest", () => {
    renderRow();
    expect(screen.queryByTitle(/^Grupo:/)).not.toBeInTheDocument();
  });

  it("shows a fallback for a missing phone", () => {
    renderRow({ g: makeGuest({ phone: undefined }) });
    expect(screen.getByText("Sem contacto")).toBeInTheDocument();
  });

  it("shows the group badge only when count > 1", () => {
    const { rerender } = renderRow({ g: makeGuest({ count: 1 }) });
    expect(screen.queryByText(/×1/)).not.toBeInTheDocument();
    rerender(
      <table><tbody><GuestTableRow {...baseProps} g={makeGuest({ count: 2 })} /></tbody></table>
    );
    expect(screen.getByText("👥 ×2")).toBeInTheDocument();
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
    await user.click(screen.getByRole("combobox", { name: "Mesa do convidado" }));
    await user.click(screen.getByRole("button", { name: "Remover convidado" })); // delete (Trash2 icon only button in this row)

    expect(onEdit).not.toHaveBeenCalled();
    expect(onSelectToggle).toHaveBeenCalled();
    expect(onDelete).toHaveBeenCalled();
  });

  it("calls onStatusChange with the answer picked on the status badge", async () => {
    const onStatusChange = vi.fn();
    const user = userEvent.setup();
    renderRow({ onStatusChange });
    await user.selectOptions(screen.getByRole("combobox", { name: "Resposta do convidado" }), "CONFIRMED");
    expect(onStatusChange).toHaveBeenCalledWith("CONFIRMED");
  });

  it("calls onTableChange with the selected table id", () => {
    const onTableChange = vi.fn();
    renderRow({ onTableChange });
    const select = screen.getByRole("combobox", { name: "Mesa do convidado" }) as HTMLSelectElement;
    select.value = "t1";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    expect(onTableChange).toHaveBeenCalledWith("t1");
  });

  it("says when the guest last opened their invitation, and nothing when they never did", () => {
    const lastOpenedAt = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
    const { unmount } = renderRow({ g: makeGuest({ openedCount: 3, lastOpenedAt }) });
    expect(screen.getByTestId("guest-row-last-opened")).toHaveTextContent("há 2 dias");
    unmount();
    renderRow({ g: makeGuest({ openedCount: 0, lastOpenedAt: null }) });
    expect(screen.queryByTestId("guest-row-last-opened")).not.toBeInTheDocument();
  });
});
