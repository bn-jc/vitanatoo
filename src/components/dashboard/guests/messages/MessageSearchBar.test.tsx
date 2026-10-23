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
      />
    );
    expect(screen.getByText("Exportar").closest("button")).toBeDisabled();
  });

  it("offers no way to edit the messages: WhatsApp sends the approved templates", () => {
    render(
      <MessageSearchBar
        searchTerm=""
        onSearchChange={vi.fn()}
        onExport={vi.fn()}
        exportDisabled={false}
        exportLabel="Exportar"
      />
    );
    expect(screen.queryByRole("button", { name: "Editar mensagens" })).toBeNull();
  });
});
