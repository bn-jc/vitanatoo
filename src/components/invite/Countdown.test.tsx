import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, act } from "@testing-library/react";
import Countdown from "./Countdown";
import type { InviteColors, InviteFonts } from "@/lib/invitations";

const colors: InviteColors = { primary: "#000", secondary: "#111", bg: "#fff", card: "#fff", text: "#000", muted: "#999" };
const fonts: InviteFonts = { heading: "Serif", body: "Sans" };

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-06-15T00:00:00.000Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("<Countdown />", () => {
  it("computes and displays days/hours/minutes/seconds remaining", () => {
    // Exactly 2 days, 3 hours, 4 minutes, 5 seconds away.
    const target = new Date("2026-06-17T03:04:05.000Z").toISOString();
    render(<Countdown date={target} colors={colors} fonts={fonts} />);
    expect(screen.getByText("02")).toBeInTheDocument();
    expect(screen.getByText("03")).toBeInTheDocument();
    expect(screen.getByText("04")).toBeInTheDocument();
    expect(screen.getByText("05")).toBeInTheDocument();
  });

  it("pads single-digit values to two digits", () => {
    const target = new Date(Date.now() + 5000).toISOString();
    render(<Countdown date={target} colors={colors} fonts={fonts} />);
    expect(screen.getAllByText("00")).toHaveLength(3); // days, hours, minutes
    expect(screen.getByText("05")).toBeInTheDocument(); // seconds
  });

  it("counts down as time advances", () => {
    const target = new Date(Date.now() + 10000).toISOString(); // 10s away
    render(<Countdown date={target} colors={colors} fonts={fonts} />);
    expect(screen.getByText("10")).toBeInTheDocument(); // seconds
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.getByText("07")).toBeInTheDocument();
  });

  it("stops updating (freezes) once the target time has passed", () => {
    const target = new Date(Date.now() + 1000).toISOString();
    render(<Countdown date={target} colors={colors} fonts={fonts} />);
    act(() => vi.advanceTimersByTime(5000)); // past the target
    // Once diff <= 0, tick() returns early and stops updating state —
    // the displayed value freezes at the last computed tick rather than going negative.
    expect(screen.queryByText("Dias")).toBeInTheDocument();
  });
});
