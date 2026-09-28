import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import GuestBulkBar from "./GuestBulkBar";

describe("<GuestBulkBar />", () => {
  it("renders nothing when no guests are selected", () => {
    const { container } = render(
      <GuestBulkBar selectedCount={0} onConfirmStatus={vi.fn()} onDelete={vi.fn()} onClear={vi.fn()} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the selected count", () => {
    render(<GuestBulkBar selectedCount={3} onConfirmStatus={vi.fn()} onDelete={vi.fn()} onClear={vi.fn()} />);
    expect(screen.getByText("3 convidados selecionados")).toBeInTheDocument();
  });

  it("calls onConfirmStatus with CONFIRMED and PENDING from the respective buttons", async () => {
    const onConfirmStatus = vi.fn();
    const user = userEvent.setup();
    render(<GuestBulkBar selectedCount={2} onConfirmStatus={onConfirmStatus} onDelete={vi.fn()} onClear={vi.fn()} />);

    await user.click(screen.getByText("Confirmar"));
    expect(onConfirmStatus).toHaveBeenCalledWith("CONFIRMED");

    await user.click(screen.getByText("Pendente"));
    expect(onConfirmStatus).toHaveBeenCalledWith("PENDING");
  });

  it("calls onDelete and onClear", async () => {
    const onDelete = vi.fn();
    const onClear = vi.fn();
    const user = userEvent.setup();
    render(<GuestBulkBar selectedCount={1} onConfirmStatus={vi.fn()} onDelete={onDelete} onClear={onClear} />);

    await user.click(screen.getByTitle("Eliminar selecionados"));
    expect(onDelete).toHaveBeenCalled();

    await user.click(screen.getByTitle("Limpar seleção"));
    expect(onClear).toHaveBeenCalled();
  });
  it("moves the selection into a group, or out of any group, from the group picker", async () => {
    const onAssignGroup = vi.fn();
    const user = userEvent.setup();
    const groups = [{ id: "grp1", name: "Amigos", invitationId: "inv1" }];
    render(<GuestBulkBar selectedCount={2} groups={groups} onAssignGroup={onAssignGroup} onConfirmStatus={vi.fn()} onDelete={vi.fn()} onClear={vi.fn()} />);

    const select = screen.getByLabelText("Mover para grupo") as HTMLSelectElement;
    await user.selectOptions(select, "grp1");
    expect(onAssignGroup).toHaveBeenLastCalledWith("grp1", "Amigos");
    expect(select.value).toBe("");

    await user.selectOptions(select, "Sem grupo");
    expect(onAssignGroup).toHaveBeenLastCalledWith(null, "Sem grupo");
  });

  it("hides the group picker when there are no groups", () => {
    render(<GuestBulkBar selectedCount={2} groups={[]} onAssignGroup={vi.fn()} onConfirmStatus={vi.fn()} onDelete={vi.fn()} onClear={vi.fn()} />);
    expect(screen.queryByLabelText("Mover para grupo")).not.toBeInTheDocument();
  });
});
