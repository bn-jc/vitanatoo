import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import RsvpCardPreview from "./RsvpCardPreview";

const colors = { primary: "#000", muted: "#999" };

describe("<RsvpCardPreview />", () => {
  it("shows the card inline and links to the full-size image", () => {
    render(<RsvpCardPreview src="/api/guests/g1/rsvp-card" colors={colors} />);
    const url = "/api/guests/g1/rsvp-card?format=png&inline=1";
    expect(screen.getByRole("img")).toHaveAttribute("src", url);
    expect(screen.getByTestId("rsvp-card-preview")).toHaveAttribute("href", url);
  });

  it("swaps the spinner for the image once it loads", () => {
    const { container } = render(<RsvpCardPreview src="/x" colors={colors} />);
    expect(container.querySelector(".spin")).toBeInTheDocument();
    fireEvent.load(screen.getByRole("img"));
    expect(container.querySelector(".spin")).not.toBeInTheDocument();
    expect(screen.getByRole("img")).toHaveStyle({ opacity: "1" });
  });

  it("disappears when the card can't be drawn", () => {
    render(<RsvpCardPreview src="/x" colors={colors} />);
    fireEvent.error(screen.getByRole("img"));
    expect(screen.queryByTestId("rsvp-card-preview")).not.toBeInTheDocument();
  });
});
