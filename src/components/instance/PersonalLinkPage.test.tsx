import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import PersonalLinkPage from "./PersonalLinkPage";

describe("<PersonalLinkPage />", () => {
  it("shows only the branding, the personal-link message and a link to the brand site", () => {
    const { container } = render(<PersonalLinkPage />);

    expect(screen.getByText("Vitana.rsvp")).toBeInTheDocument();
    expect(screen.getByText(/Use o link que recebeu/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Criado com Vitana.rsvp" })).toHaveAttribute("href", "https://vitana.rsvp");
    // No login link or anything else to click into.
    expect(container.querySelectorAll("a")).toHaveLength(1);
  });
});
