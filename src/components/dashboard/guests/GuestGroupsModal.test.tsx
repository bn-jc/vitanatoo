import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { suggestedGroupNames } from "@/lib/guests/groups";
import GuestGroupsModal from "./GuestGroupsModal";
import type { Guest, GuestGroup } from "@/lib/invitations";

const groups: GuestGroup[] = [{ id: "grp1", name: "Família da Noiva", invitationId: "inv1" }];
const guests = [{ id: "g1", groupId: "grp1", count: 3 }, { id: "g2", count: 2 }] as Guest[];

function renderModal(props: Partial<React.ComponentProps<typeof GuestGroupsModal>> = {}) {
  const handlers = {
    onCreate: vi.fn().mockResolvedValue(true),
    onRename: vi.fn().mockResolvedValue(true),
    onDelete: vi.fn(),
    onClose: vi.fn(),
  };
  render(<GuestGroupsModal show groups={groups} guests={guests} {...handlers} {...props} />);
  return handlers;
}

describe("<GuestGroupsModal />", () => {
  it("renders nothing when hidden", () => {
    const { container } = render(
      <GuestGroupsModal show={false} groups={groups} guests={guests} onCreate={vi.fn()} onRename={vi.fn()} onDelete={vi.fn()} onClose={vi.fn()} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("lists groups with their headcount and hides suggestions already created", () => {
    renderModal();
    expect(screen.getByText("Família da Noiva")).toBeInTheDocument();
    expect(screen.getByText("3 pess.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Família da Noiva" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Família do Noivo" })).toBeInTheDocument();
  });

  it("suggests a birthday's own groups, never the couple's sides", () => {
    renderModal({ groups: [], suggestedNames: suggestedGroupNames({ type: "birthday" }) });
    expect(screen.getByRole("button", { name: "Escola" })).toBeInTheDocument();
    expect(screen.queryByText(/Noiv/)).not.toBeInTheDocument();
  });

  it("creates a typed group and clears the input on success", async () => {
    const user = userEvent.setup();
    const { onCreate } = renderModal();
    const input = screen.getByLabelText("Nome do novo grupo") as HTMLInputElement;
    await user.type(input, "Vizinhos");
    await user.click(screen.getByRole("button", { name: /Criar/ }));
    expect(onCreate).toHaveBeenCalledWith("Vizinhos");
    expect(input.value).toBe("");
  });

  it("creates a suggested group in one click", async () => {
    const user = userEvent.setup();
    const { onCreate } = renderModal();
    await user.click(screen.getByRole("button", { name: /Trabalho/ }));
    expect(onCreate).toHaveBeenCalledWith("Trabalho");
  });

  it("renames a group inline", async () => {
    const user = userEvent.setup();
    const { onRename } = renderModal();
    await user.click(screen.getByLabelText("Renomear Família da Noiva"));
    const input = screen.getByLabelText("Novo nome do grupo");
    await user.clear(input);
    await user.type(input, "Família da Ana{Enter}");
    expect(onRename).toHaveBeenCalledWith("grp1", "Família da Ana");
    expect(screen.queryByLabelText("Novo nome do grupo")).not.toBeInTheDocument();
  });

  it("asks the parent to delete a group", async () => {
    const user = userEvent.setup();
    const { onDelete } = renderModal();
    await user.click(screen.getByLabelText("Eliminar Família da Noiva"));
    expect(onDelete).toHaveBeenCalledWith(groups[0]);
  });
});
