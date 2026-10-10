import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import CoverPhotoReveal from "./CoverPhotoReveal";
import type { Invitation, InviteColors, InviteFonts } from "@/lib/invitations";

const c = { primary: "#A9784B" } as InviteColors;
const f = { heading: "Playfair Display", body: "Outfit" } as InviteFonts;
const inv = {
  groomName: "Dércio", brideName: "Yolanda", eventDate: "2027-10-10T15:00:00.000Z",
  splashImage: "https://cdn/cover.jpg", splashFocus: "47% 56%", splashStyle: "clean",
} as Invitation;

function setup(overrides: Partial<Invitation> = {}) {
  const onDone = vi.fn();
  render(<CoverPhotoReveal inv={{ ...inv, ...overrides }} c={c} f={f} theme="light" formatDate={() => "10 de Outubro de 2027"} onDone={onDone} />);
  return { onDone };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("CoverPhotoReveal", () => {
  it("shows the cover photo sharp at the focus point, with the names and date", () => {
    setup();
    const photo = screen.getByTestId("cover-photo-reveal").querySelector("img")!;
    expect(photo.getAttribute("src")).toBe("https://cdn/cover.jpg");
    expect(photo.style.objectPosition).toBe("47% 56%");
    expect(photo.style.filter).toBe("");
    expect(screen.getByText("Dércio & Yolanda")).toBeInTheDocument();
    expect(screen.getByText("10 de Outubro de 2027")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continuar" })).toHaveFocus();
  });

  it("names the couple in the same order as the cover just seen", () => {
    setup({ splashStyle: "envelope" });
    expect(screen.getByText("Yolanda & Dércio")).toBeInTheDocument();
  });

  it("follows the couple's chosen order whatever the cover", () => {
    setup({ splashStyle: "envelope", nameOrder: "groom-first" });
    expect(screen.getByText("Dércio & Yolanda")).toBeInTheDocument();
  });

  it("fades into the invitation on its own after a few seconds", () => {
    const { onDone } = setup();
    act(() => { vi.advanceTimersByTime(4000); });
    expect(onDone).not.toHaveBeenCalled();
    expect(screen.getByTestId("cover-photo-reveal").style.opacity).toBe("0");
    act(() => { vi.advanceTimersByTime(700); });
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["the button", () => fireEvent.click(screen.getByRole("button", { name: "Continuar" }))],
    ["anywhere", () => fireEvent.click(screen.getByTestId("cover-photo-reveal"))],
  ])("skips straight away on a tap on %s", (_where, tap) => {
    const { onDone } = setup();
    act(() => { tap(); });
    act(() => { vi.advanceTimersByTime(700); });
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
