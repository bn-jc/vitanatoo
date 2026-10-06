import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MessageSearchBar from "./MessageSearchBar";

describe("<MessageSearchBar />", () => {
  it("reports search input changes", async () => {
    const onSearchChange = vi.fn();
    const user = userEvent.setup();
    render(
      <MessageSearchBar
        searchTerm=""
        onSearchChange={onSearchChange}
        onExport={vi.fn()}
        exportDisabled={false}
        exportLabel="Exportar"
        onEditTemplates={vi.fn()}
      />
    );
    await user.type(screen.getByPlaceholderText("Procurar convidados..."), "a");
    expect(onSearchChange).toHaveBeenCalledWith("a");
  });

  it("disables export when there's nothing to export", () => {
    render(
      <MessageSearchBar
        searchTerm=""
        onSearchChange={vi.fn()}
        onExport={vi.fn()}
        exportDisabled
        exportLabel="Exportar"
        onEditTemplates={vi.fn()}
      />
    );
    expect(screen.getByText("Exportar").closest("button")).toBeDisabled();
  });

  it("calls onEditTemplates when the templates button is clicked", async () => {
    const onEditTemplates = vi.fn();
    const user = userEvent.setup();
    render(
      <MessageSearchBar
        searchTerm=""
        onSearchChange={vi.fn()}
        onExport={vi.fn()}
        exportDisabled={false}
        exportLabel="Exportar"
        onEditTemplates={onEditTemplates}
      />
    );
    await user.click(screen.getByRole("button", { name: "Editar mensagens" }));
    expect(onEditTemplates).toHaveBeenCalled();
  });
});
