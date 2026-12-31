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
  it("renders nothing when the invite hasn't been opened yet", () => {
    const { container } = render(<InviteNavigation isOpened={false} c={colors} theme="light" setTheme={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows all nav items when no activeSections filter is given", () => {
    render(<InviteNavigation isOpened={true} c={colors} theme="light" setTheme={vi.fn()} />);
    expect(screen.getByText("Início")).toBeInTheDocument();
    expect(screen.getByText("Confirmar")).toBeInTheDocument();
    expect(screen.getByText("Galeria")).toBeInTheDocument();
  });

  it("leads to the answer's card, past the countdown above it, and says so once answered", () => {
    document.body.insertAdjacentHTML("beforeend", '<div id="rsvp"><div id="rsvp-card"></div></div>');
    const card = document.getElementById("rsvp-card")!;
    card.scrollIntoView = vi.fn();
    const { rerender } = render(<InviteNavigation isOpened={true} c={colors} theme="light" setTheme={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Confirmar" }));
    expect(card.scrollIntoView).toHaveBeenCalled();
    rerender(<InviteNavigation isOpened={true} c={colors} theme="light" setTheme={vi.fn()} answered />);
    expect(screen.getByRole("button", { name: "Resposta" })).toBeInTheDocument();
    document.getElementById("rsvp")!.remove();
  });

  it("filters nav items to only the active sections (plus always-shown home)", () => {
    render(<InviteNavigation isOpened={true} c={colors} theme="light" setTheme={vi.fn()} activeSections={["rsvp"]} />);
    expect(screen.getByText("Início")).toBeInTheDocument();
    expect(screen.getByText("Confirmar")).toBeInTheDocument();
    expect(screen.queryByText("Galeria")).not.toBeInTheDocument();
    expect(screen.queryByText("Casal")).not.toBeInTheDocument();
  });

  it("toggles the theme when the theme button is clicked", () => {
    const setTheme = vi.fn();
    render(<InviteNavigation isOpened={true} c={colors} theme="light" setTheme={setTheme} />);
    fireEvent.click(screen.getByRole("button", { name: /Ver com fundo/ }));
    expect(setTheme).toHaveBeenCalledWith("dark");
  });

  it("scrolls to the top when the home nav item is clicked", () => {
    const scrollToSpy = vi.fn();
    vi.stubGlobal("scrollTo", scrollToSpy);
    render(<InviteNavigation isOpened={true} c={colors} theme="light" setTheme={vi.fn()} />);
    fireEvent.click(screen.getByText("Início"));
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
  });
});
