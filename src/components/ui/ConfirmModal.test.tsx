import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import ConfirmModal, { type ConfirmModalState } from "./ConfirmModal";

function modal(overrides: Partial<ConfirmModalState> = {}): ConfirmModalState {
  return { show: true, title: "Remover Mesa", description: "Tem a certeza?", onConfirm: vi.fn(), ...overrides };
}

describe("<ConfirmModal />", () => {
  it("renders nothing while closed", () => {
    const { container } = render(<ConfirmModal confirmModal={modal({ show: false })} onCancel={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("defaults to a removal: 'Remover', with focus on Cancelar", () => {
    render(<ConfirmModal confirmModal={modal()} onCancel={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Remover" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancelar" })).toHaveFocus();
  });

  it("a non-destructive confirmation says 'Confirmar' and focuses it", () => {
    render(<ConfirmModal confirmModal={modal({ tone: "primary", title: "Publicar o convite?" })} onCancel={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Confirmar" })).toHaveFocus();
  });

  it("a careful one starts on Cancelar, and says what changes", () => {
    render(<ConfirmModal confirmModal={modal({ tone: "primary", careful: true, changes: [{ label: "Plano", from: "Grátis", to: "Essencial" }] })} onCancel={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Cancelar" })).toHaveFocus();
    expect(screen.getByRole("alertdialog")).toHaveAccessibleDescription(/Plano\s*Grátis.*passa a.*Essencial/);
  });

  it("shows the exact message and a note, as part of the dialog's description", () => {
    render(<ConfirmModal confirmModal={modal({ tone: "primary", description: "Recebe esta mensagem:", preview: "Estimado(a) Ana,\n\nInformamos…", note: "1 fica de fora." })} onCancel={vi.fn()} />);
    const dialog = screen.getByRole("alertdialog");
    expect(dialog).toHaveAccessibleDescription(/Recebe esta mensagem:[\s\S]*Estimado\(a\) Ana,[\s\S]*1 fica de fora\./);
  });

  it("confirms, then closes", () => {
    const state = modal({ confirmText: "Apagar" });
    const onCancel = vi.fn();
    render(<ConfirmModal confirmModal={state} onCancel={onCancel} />);
    fireEvent.click(screen.getByRole("button", { name: "Apagar" }));
    expect(state.onConfirm).toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalled();
  });

  it("closes without confirming on Escape or a click outside", () => {
    const state = modal();
    const onCancel = vi.fn();
    render(<ConfirmModal confirmModal={state} onCancel={onCancel} />);
    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.click(screen.getByRole("alertdialog").parentElement!);
    expect(onCancel).toHaveBeenCalledTimes(2);
    expect(state.onConfirm).not.toHaveBeenCalled();
  });
});
