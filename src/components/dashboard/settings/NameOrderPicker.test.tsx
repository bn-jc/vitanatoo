import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import type { Invitation } from "@/lib/invitations";
import NameOrderPicker from "./NameOrderPicker";

const inv = (overrides: Partial<Invitation> = {}) =>
  ({ id: "inv1", groomName: "Ben Chambule", brideName: "Luy Matos", ...overrides }) as Invitation;

describe("<NameOrderPicker />", () => {
  it("shows the couple's names both ways, groom first selected by default", () => {
    render(<NameOrderPicker inv={inv()} updateInv={vi.fn()} />);
    expect(screen.getByRole("radio", { name: "Ben & Luy" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "Luy & Ben" })).toHaveAttribute("aria-checked", "false");
  });

  it("saves the chosen order", () => {
    const updateInv = vi.fn();
    render(<NameOrderPicker inv={inv()} updateInv={updateInv} />);
    fireEvent.click(screen.getByRole("radio", { name: "Luy & Ben" }));
    expect(updateInv).toHaveBeenCalledWith({ nameOrder: "bride-first" });
  });

  it("reflects a saved bride-first order", () => {
    render(<NameOrderPicker inv={inv({ nameOrder: "bride-first" })} updateInv={vi.fn()} />);
    expect(screen.getByRole("radio", { name: "Luy & Ben" })).toHaveAttribute("aria-checked", "true");
  });
});
