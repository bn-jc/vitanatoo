import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

const trackSalesContact = vi.fn();
vi.mock("@/lib/posthog-client", () => ({
  trackSalesContact: (...args: unknown[]) => trackSalesContact(...args),
}));

import SalesContactLink from "./SalesContactLink";

describe("<SalesContactLink />", () => {
  it("opens the contact link in the same tab and records the click with its placement", () => {
    render(<SalesContactLink href="https://wa.me/258841234567?text=Ol%C3%A1" placement="hero">Fale Connosco</SalesContactLink>);

    const link = screen.getByRole("link", { name: "Fale Connosco" });
    expect(link).toHaveAttribute("href", "https://wa.me/258841234567?text=Ol%C3%A1");
    expect(link).not.toHaveAttribute("target");

    fireEvent.click(link);
    expect(trackSalesContact).toHaveBeenCalledWith("hero");
  });
});
