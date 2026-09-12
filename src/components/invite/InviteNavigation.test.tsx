import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import InviteNavigation from "./InviteNavigation";
import type { InviteColors } from "@/lib/invitations";

const colors: InviteColors = { primary: "#000", secondary: "#111", bg: "#fff", card: "#fff", text: "#000", muted: "#999" };

class FakeIntersectionObserver {
  observe = vi.fn();
  disconnect = vi.fn();
  unobserve = vi.fn();
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
});

describe("<InviteNavigation />", () => {
  it("renders nothing when shouldBlock is true", () => {
    const { container } = render(<InviteNavigation shouldBlock={true} isOpened={true} c={colors} theme="light" setTheme={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders nothing when the invite hasn't been opened yet", () => {
    const { container } = render(<InviteNavigation shouldBlock={false} isOpened={false} c={colors} theme="light" setTheme={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows all nav items when no activeSections filter is given", () => {
    render(<InviteNavigation shouldBlock={false} isOpened={true} c={colors} theme="light" setTheme={vi.fn()} />);
    expect(screen.getByText("Início")).toBeInTheDocument();
    expect(screen.getByText("RSVP")).toBeInTheDocument();
    expect(screen.getByText("Galeria")).toBeInTheDocument();
  });

  it("filters nav items to only the active sections (plus always-shown home)", () => {
    render(<InviteNavigation shouldBlock={false} isOpened={true} c={colors} theme="light" setTheme={vi.fn()} activeSections={["rsvp"]} />);
    expect(screen.getByText("Início")).toBeInTheDocument();
    expect(screen.getByText("RSVP")).toBeInTheDocument();
    expect(screen.queryByText("Galeria")).not.toBeInTheDocument();
    expect(screen.queryByText("Casal")).not.toBeInTheDocument();
  });

  it("toggles the theme when the theme button is clicked", () => {
    const setTheme = vi.fn();
    render(<InviteNavigation shouldBlock={false} isOpened={true} c={colors} theme="light" setTheme={setTheme} />);
    fireEvent.click(screen.getByRole("button", { name: "" }));
    expect(setTheme).toHaveBeenCalledWith("dark");
  });

  it("scrolls to the top when the home nav item is clicked", () => {
    const scrollToSpy = vi.fn();
    vi.stubGlobal("scrollTo", scrollToSpy);
    render(<InviteNavigation shouldBlock={false} isOpened={true} c={colors} theme="light" setTheme={vi.fn()} />);
    fireEvent.click(screen.getByText("Início"));
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
  });
});
