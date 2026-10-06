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
    expect(screen.getByText("3 selecionados")).toBeInTheDocument();
  });

  it("sets the answer of every selected guest from the Resposta picker", async () => {
    const onConfirmStatus = vi.fn();
    const user = userEvent.setup();
    render(<GuestBulkBar selectedCount={2} onConfirmStatus={onConfirmStatus} onDelete={vi.fn()} onClear={vi.fn()} />);
    const picker = screen.getByLabelText("Mudar a resposta") as HTMLSelectElement;

    await user.selectOptions(picker, "CONFIRMED");
    expect(onConfirmStatus).toHaveBeenLastCalledWith("CONFIRMED");
    expect(picker.value).toBe("");

    await user.selectOptions(picker, "DECLINED");
    expect(onConfirmStatus).toHaveBeenLastCalledWith("DECLINED");
  });

  it("seats the selection at a table, or unseats it", async () => {
    const onAssignTable = vi.fn();
    const user = userEvent.setup();
    const tables = [{ id: "t1", name: "Mesa 1", capacity: 8, invitationId: "inv1" }];
    render(<GuestBulkBar selectedCount={2} tables={tables} onAssignTable={onAssignTable} onConfirmStatus={vi.fn()} onDelete={vi.fn()} onClear={vi.fn()} />);
    const picker = screen.getByLabelText("Sentar na mesa");
    await user.selectOptions(picker, "t1");
    expect(onAssignTable).toHaveBeenLastCalledWith(tables[0]);
    await user.selectOptions(picker, "Sem mesa");
    expect(onAssignTable).toHaveBeenLastCalledWith(null);
  });

  it("offers to select everyone the filters show", async () => {
    const onSelectAllFiltered = vi.fn();
    const user = userEvent.setup();
    render(<GuestBulkBar selectedCount={2} filteredCount={120} onSelectAllFiltered={onSelectAllFiltered} onConfirmStatus={vi.fn()} onDelete={vi.fn()} onClear={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Selecionar todos os 120" }));
    expect(onSelectAllFiltered).toHaveBeenCalled();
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
