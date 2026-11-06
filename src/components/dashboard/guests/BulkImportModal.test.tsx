import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import BulkImportModal, { type ImportPreview } from "./BulkImportModal";

function makePreview(overrides: Partial<ImportPreview> = {}): ImportPreview {
  return {
    show: true,
    guests: [{ name: "Ana", phone: "841234567", count: 2, tableName: "Mesa 1", message: "" }],
    fileName: "guests.xlsx",
    errors: [],
    warnings: [],
    ...overrides,
  };
}

describe("<BulkImportModal />", () => {
  it("renders nothing when there is no preview", () => {
    const { container } = render(<BulkImportModal importPreview={null} importing={false} onConfirm={vi.fn()} onCancel={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders nothing when the preview isn't shown", () => {
    const { container } = render(<BulkImportModal importPreview={makePreview({ show: false })} importing={false} onConfirm={vi.fn()} onCancel={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the file name and detected guest count", () => {
    render(<BulkImportModal importPreview={makePreview()} importing={false} onConfirm={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByText("guests.xlsx")).toBeInTheDocument();
    expect(screen.getByText(/1 novo/)).toBeInTheDocument();
  });

  it("shows a Grupo column only when the file has one", () => {
    const { unmount } = render(<BulkImportModal importPreview={makePreview()} importing={false} onConfirm={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.queryByText("Grupo")).not.toBeInTheDocument();
    unmount();

    render(
      <BulkImportModal
        importPreview={makePreview({
          guests: [
            { name: "Ana", phone: "", count: 1, tableName: "", message: "", groupName: "Amigos" },
            { name: "Rui", phone: "", count: 1, tableName: "", message: "", groupName: "" },
          ],
        })}
        importing={false}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    expect(screen.getByText("Grupo")).toBeInTheDocument();
    expect(screen.getByText("Amigos")).toBeInTheDocument();
  });

  it("splits the count into new vs. updated, and badges each row accordingly", () => {
    render(
      <BulkImportModal
        importPreview={makePreview({
          guests: [
            { name: "Ana", phone: "", count: 1, tableName: "", message: "" },
            { id: "g1", name: "Bruno", phone: "", count: 1, tableName: "", message: "" },
          ],
        })}
        importing={false}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    expect(screen.getByText(/1 novo, 1 atualizado/)).toBeInTheDocument();
    expect(screen.getByText("Novo")).toBeInTheDocument();
    expect(screen.getByText("Atualizar")).toBeInTheDocument();
  });

  it("renders the previewed guest rows, with dashes for missing phone/table", () => {
    render(
      <BulkImportModal
        importPreview={makePreview({ guests: [{ name: "Bruno", phone: "", count: 1, tableName: "", message: "" }] })}
        importing={false}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    expect(screen.getByText("Bruno")).toBeInTheDocument();
    expect(screen.getAllByText("—")).toHaveLength(2);
  });

  it("shows the validation error list when present, and disables Confirm", () => {
    render(<BulkImportModal importPreview={makePreview({ errors: ["Linha 1: erro"] })} importing={false} onConfirm={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByText("Linha 1: erro")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Confirmar e Importar/ })).toBeDisabled();
  });

  it("enables Confirm when there are no errors and calls onConfirm when clicked", async () => {
    const onConfirm = vi.fn();
    const user = userEvent.setup();
    render(<BulkImportModal importPreview={makePreview()} importing={false} onConfirm={onConfirm} onCancel={vi.fn()} />);
    const button = screen.getByRole("button", { name: /Confirmar e Importar/ });
    expect(button).toBeEnabled();
    await user.click(button);
    expect(onConfirm).toHaveBeenCalled();
  });

  it("shows a spinner and disables both actions while importing", () => {
    render(<BulkImportModal importPreview={makePreview()} importing onConfirm={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByText("A importar...")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /A importar/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();
  });

  it("calls onCancel from the Cancelar button and the close (X) button", async () => {
    const onCancel = vi.fn();
    const user = userEvent.setup();
    render(<BulkImportModal importPreview={makePreview()} importing={false} onConfirm={vi.fn()} onCancel={onCancel} />);
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("button", { name: "Fechar" }));
    expect(onCancel).toHaveBeenCalledTimes(2);
  });

  it("closes on backdrop click only when not importing", () => {
    const onCancel = vi.fn();
    const { rerender } = render(<BulkImportModal importPreview={makePreview()} importing onConfirm={vi.fn()} onCancel={onCancel} />);
    const backdrop = document.querySelector(".modal-container")?.parentElement as HTMLElement;
    fireEvent.click(backdrop);
    expect(onCancel).not.toHaveBeenCalled();

    rerender(<BulkImportModal importPreview={makePreview()} importing={false} onConfirm={vi.fn()} onCancel={onCancel} />);
    fireEvent.click(backdrop);
    expect(onCancel).toHaveBeenCalled();
  });

  it("shows how many are coming and who, from the file's Vêm and Acompanhantes columns", () => {
    render(
      <BulkImportModal
        importPreview={makePreview({ guests: [{ name: "Ana", phone: "", count: 4, tableName: "", message: "", attendingCount: 3, companionNames: ["Rui", "Sara"] }] })}
        importing={false} onConfirm={vi.fn()} onCancel={vi.fn()}
      />
    );
    expect(screen.getByText("3 de 4")).toBeInTheDocument();
    expect(screen.getByTestId("import-preview-companions")).toHaveTextContent("com Rui e Sara");
  });
});
