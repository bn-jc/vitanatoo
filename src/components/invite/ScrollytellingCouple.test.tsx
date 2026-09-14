import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import ScrollytellingCouple from "./ScrollytellingCouple";
import type { InviteColors, InviteFonts } from "@/lib/invitations";

const colors: InviteColors = { primary: "#000", secondary: "#111", bg: "#fff", card: "#fff", text: "#000", muted: "#999" };
const fonts: InviteFonts = { heading: "Serif", body: "Sans" };

describe("<ScrollytellingCouple />", () => {
  it("renders without crashing, with default title/subtitle", () => {
    render(<ScrollytellingCouple colors={colors} fonts={fonts} />);
    expect(screen.getByText("Dois Caminhos, Um Destino")).toBeInTheDocument();
    expect(screen.getByText("Onde o amor se une para sempre")).toBeInTheDocument();
  });

  it("renders custom title and subtitle when provided", () => {
    render(<ScrollytellingCouple colors={colors} fonts={fonts} title="Nossa História" subtitle="Um novo começo" />);
    expect(screen.getByText("Nossa História")).toBeInTheDocument();
    expect(screen.getByText("Um novo começo")).toBeInTheDocument();
  });

  it("calls onScrollNext when the scroll button is clicked", () => {
    const onScrollNext = vi.fn();
    render(<ScrollytellingCouple colors={colors} fonts={fonts} onScrollNext={onScrollNext} />);
    fireEvent.click(screen.getByRole("button", { name: "Continue a rolar" }));
    expect(onScrollNext).toHaveBeenCalled();
  });
});
