import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render } from "@testing-library/react";

const track = vi.hoisted(() => vi.fn());
vi.mock("@/lib/posthog-client", () => ({ trackPageProgress: track }));

import PageProgress from "./PageProgress";

const scrollTo = (y: number) => {
  Object.defineProperty(window, "scrollY", { value: y, configurable: true });
  window.dispatchEvent(new Event("scroll"));
};
const marks = (kind: string) => track.mock.calls.filter((c) => c[1] === kind).map((c) => c[2]);

beforeEach(() => {
  vi.useFakeTimers();
  track.mockReset();
  Object.defineProperty(window, "innerHeight", { value: 800, configurable: true });
  Object.defineProperty(document.documentElement, "scrollHeight", { value: 8000, configurable: true });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  Reflect.deleteProperty(document.documentElement, "scrollHeight");
  Reflect.deleteProperty(window, "scrollY");
});

describe("<PageProgress />", () => {
  it("counts only the time the page is on screen, each mark once", () => {
    const visible = vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
    render(<PageProgress page="landing" />);
    vi.advanceTimersByTime(4000);
    expect(marks("seconds")).toEqual([3]);
    visible.mockReturnValue("hidden");
    vi.advanceTimersByTime(60_000);
    expect(marks("seconds")).toEqual([3]);
    visible.mockReturnValue("visible");
    vi.advanceTimersByTime(120_000);
    expect(marks("seconds")).toEqual([3, 10, 30, 60]);
  });

  it("tells how far down it was read, each mark once", () => {
    render(<PageProgress page="landing" />);
    scrollTo(100);
    expect(marks("scroll")).toEqual([]);
    scrollTo(3400);
    scrollTo(0);
    scrollTo(3400);
    expect(marks("scroll")).toEqual([25, 50]);
    scrollTo(7199.5);
    expect(marks("scroll")).toEqual([25, 50, 75, 100]);
  });

  it("stops when the page is left", () => {
    render(<PageProgress page="landing" />).unmount();
    vi.advanceTimersByTime(60_000);
    scrollTo(7200);
    expect(track).not.toHaveBeenCalled();
  });
});
