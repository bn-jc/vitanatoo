import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { useHideWhileReading } from "./useHideWhileReading";

function Page({ enabled }: { enabled: boolean }) {
  return <div data-testid="page" ref={useHideWhileReading<HTMLDivElement>(enabled)} />;
}

function scrollTo(y: number) {
  Object.defineProperty(window, "scrollY", { value: y, configurable: true });
  window.dispatchEvent(new Event("scroll"));
}

describe("useHideWhileReading", () => {
  it("marks the page while scrolling down, and not when going back up or at the top", () => {
    scrollTo(0);
    render(<Page enabled />);
    const page = screen.getByTestId("page");
    scrollTo(60);
    expect(page).not.toHaveAttribute("data-reading");
    scrollTo(400);
    expect(page).toHaveAttribute("data-reading");
    scrollTo(395); // a resting thumb
    expect(page).toHaveAttribute("data-reading");
    scrollTo(300);
    expect(page).not.toHaveAttribute("data-reading");
    scrollTo(500);
    scrollTo(0);
    expect(page).not.toHaveAttribute("data-reading");
  });

  it("does nothing on an invitation without the setting", () => {
    scrollTo(0);
    render(<Page enabled={false} />);
    scrollTo(400);
    expect(screen.getByTestId("page")).not.toHaveAttribute("data-reading");
  });
});
