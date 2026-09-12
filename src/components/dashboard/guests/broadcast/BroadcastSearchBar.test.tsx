import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import BroadcastSearchBar from "./BroadcastSearchBar";

const baseProps = {
  searchTerm: "",
  onSearchChange: vi.fn(),
  onExport: vi.fn(),
  exportDisabled: false,
  onEditTemplate: vi.fn(),
};

describe("<BroadcastSearchBar />", () => {
  it("shows the current search term", () => {
    render(<BroadcastSearchBar {...baseProps} searchTerm="Ana" />);
    expect(screen.getByPlaceholderText(/Procurar convidados/)).toHaveValue("Ana");
  });

  it("calls onSearchChange as the user types", async () => {
    const onSearchChange = vi.fn();
    const user = userEvent.setup();
    render(<BroadcastSearchBar {...baseProps} onSearchChange={onSearchChange} />);
    await user.type(screen.getByPlaceholderText(/Procurar convidados/), "a");
    expect(onSearchChange).toHaveBeenCalledWith("a");
  });

  it("disables export and skips onExport when exportDisabled", async () => {
    const onExport = vi.fn();
    const user = userEvent.setup();
    render(<BroadcastSearchBar {...baseProps} onExport={onExport} exportDisabled />);
    const button = screen.getByRole("button", { name: /Exportar Fila/ });
    expect(button).toBeDisabled();
    await user.click(button);
    expect(onExport).not.toHaveBeenCalled();
  });

  it("calls onExport when enabled", async () => {
    const onExport = vi.fn();
    const user = userEvent.setup();
    render(<BroadcastSearchBar {...baseProps} onExport={onExport} />);
    await user.click(screen.getByRole("button", { name: /Exportar Fila/ }));
    expect(onExport).toHaveBeenCalled();
  });

  it("calls onEditTemplate", async () => {
    const onEditTemplate = vi.fn();
    const user = userEvent.setup();
    render(<BroadcastSearchBar {...baseProps} onEditTemplate={onEditTemplate} />);
    await user.click(screen.getByRole("button", { name: /Editar Modelo/ }));
    expect(onEditTemplate).toHaveBeenCalled();
  });
});
