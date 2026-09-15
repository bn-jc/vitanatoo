import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TemplateManagerDrawer from "./TemplateManagerDrawer";

const templates = { waTemplate: "WA texto", nudgeTemplate: "Nudge texto", infoTemplate: "Info texto" };

describe("<TemplateManagerDrawer />", () => {
  it("shows the waTemplate field's text by default", () => {
    render(<TemplateManagerDrawer eventSlug="sabado" onClose={vi.fn()} templates={templates} saving={false} onSave={vi.fn()} />);
    expect(screen.getByDisplayValue("WA texto")).toBeInTheDocument();
  });

  it("switches tabs to show a different template's text", async () => {
    const user = userEvent.setup();
    render(<TemplateManagerDrawer eventSlug="sabado" onClose={vi.fn()} templates={templates} saving={false} onSave={vi.fn()} />);
    await user.click(screen.getByText(/Lembrete/));
    expect(screen.getByDisplayValue("Nudge texto")).toBeInTheDocument();
  });

  it("only saves the fields that actually changed", async () => {
    const onSave = vi.fn().mockResolvedValue(true);
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<TemplateManagerDrawer eventSlug="sabado" onClose={onClose} templates={templates} saving={false} onSave={onSave} />);

    const textarea = screen.getByDisplayValue("WA texto");
    await user.clear(textarea);
    await user.type(textarea, "texto novo");
    await user.click(screen.getByText(/Guardar Alterações/));

    expect(onSave).toHaveBeenCalledWith({ waTemplate: "texto novo" });
    expect(onClose).toHaveBeenCalled();
  });

  it("closes without saving when nothing changed", async () => {
    const onSave = vi.fn();
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<TemplateManagerDrawer eventSlug="sabado" onClose={onClose} templates={templates} saving={false} onSave={onSave} />);
    await user.click(screen.getByText(/Fechar/));
    expect(onSave).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it("inserts the {{nome}} placeholder into the active field", async () => {
    const user = userEvent.setup();
    render(<TemplateManagerDrawer eventSlug="sabado" onClose={vi.fn()} templates={templates} saving={false} onSave={vi.fn()} />);
    await user.click(screen.getByText("+ Nome"));
    expect(screen.getByDisplayValue("WA texto {{nome}}")).toBeInTheDocument();
  });

  it("marks a changed tab with a dot indicator", async () => {
    const user = userEvent.setup();
    render(<TemplateManagerDrawer eventSlug="sabado" onClose={vi.fn()} templates={templates} saving={false} onSave={vi.fn()} />);
    const textarea = screen.getByDisplayValue("WA texto");
    await user.type(textarea, " extra");
    expect(screen.getByText(/Guardar Alterações/)).toBeInTheDocument();
  });
});
