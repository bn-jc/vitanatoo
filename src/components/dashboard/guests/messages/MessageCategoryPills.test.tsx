import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MessageCategoryPills from "./MessageCategoryPills";

const counts = { NOT_SENT: 4, NUDGE: 2, OPENED: 3, CONFIRMED: 5, FAILED: 1, ALL: 12 };

describe("<MessageCategoryPills />", () => {
  it("renders every bucket's count", () => {
    render(<MessageCategoryPills counts={counts} filter="NOT_SENT" onFilterChange={vi.fn()} />);
    expect(screen.getByText("📩 Por enviar").parentElement?.textContent).toContain("4");
    expect(screen.getByText("⏰ Sem resposta").parentElement?.textContent).toContain("2");
    expect(screen.getByText("👀 Viram, sem resposta").parentElement?.textContent).toContain("3");
    expect(screen.getByText("🎉 Confirmados").parentElement?.textContent).toContain("5");
    expect(screen.getByText("⚠️ Falharam").parentElement?.textContent).toContain("1");
    expect(screen.getByText("📋 Todos").parentElement?.textContent).toContain("12");
  });

  it("calls onFilterChange with the clicked bucket id", async () => {
    const onFilterChange = vi.fn();
    const user = userEvent.setup();
    render(<MessageCategoryPills counts={counts} filter="NOT_SENT" onFilterChange={onFilterChange} />);
    await user.click(screen.getByText("🎉 Confirmados"));
    expect(onFilterChange).toHaveBeenCalledWith("CONFIRMED");
  });

  it("shows a FAILED bucket with a nonzero count", async () => {
    const onFilterChange = vi.fn();
    const user = userEvent.setup();
    render(<MessageCategoryPills counts={counts} filter="NOT_SENT" onFilterChange={onFilterChange} />);
    await user.click(screen.getByText("⚠️ Falharam"));
    expect(onFilterChange).toHaveBeenCalledWith("FAILED");
  });
});
