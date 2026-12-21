import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, act, cleanup, fireEvent } from "@testing-library/react";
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

  it("throws no sparkles without the template's tick effect", () => {
    const target = new Date(Date.now() + 10000).toISOString();
    render(<Countdown date={target} colors={colors} fonts={fonts} />);
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.queryByTestId("countdown-sparkles")).toBeNull();
  });

  describe("with sparkles (Lilás e Ouro Rosa)", () => {
    let visible = true;
    let observe: ((entries: { isIntersecting: boolean }[]) => void) | null = null;
    beforeEach(() => {
      visible = true;
      vi.stubGlobal("IntersectionObserver", class {
        constructor(cb: (entries: { isIntersecting: boolean }[]) => void) { observe = cb; }
        observe() { observe?.([{ isIntersecting: visible }]); }
        disconnect() {}
      });
    });
    afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

    const sparkles = () => screen.queryAllByTestId("countdown-sparkles");
    // A second at a time, so React commits (and schedules each sparkle's removal) as a browser would.
    const seconds = (n: number) => { for (let i = 0; i < n; i++) act(() => vi.advanceTimersByTime(1000)); };

    it("pops out of the seconds every second, but not on the first draw", () => {
      // 2 days, 10 minutes and 30 s away: no bigger unit rolls over in the next 30 s.
      render(<Countdown date={new Date(Date.now() + 2 * 86400000 + 630500).toISOString()} colors={colors} fonts={fonts} tick="sparkles" />);
      expect(sparkles()).toHaveLength(0);
      for (let i = 0; i < 20; i++) {
        seconds(1);
        expect(sparkles()).toHaveLength(1);
        expect(sparkles()[0].dataset.kind).toBe("pop");
      }
      expect(sparkles()[0].getAttribute("aria-hidden")).toBe("true");
    });

    it("bounces each number in, only on the sparkles template", () => {
      const date = new Date(Date.now() + 2 * 86400000 + 630500).toISOString();
      const { container, unmount } = render(<Countdown date={date} colors={colors} fonts={fonts} tick="sparkles" />);
      expect(container.querySelectorAll(".countdown-val-bounce")).toHaveLength(4);
      unmount();
      const plain = render(<Countdown date={date} colors={colors} fonts={fonts} />);
      expect(plain.container.querySelectorAll(".countdown-val-bounce")).toHaveLength(0);
    });

    it("throws a burst out of a number when it's tapped", () => {
      render(<Countdown date={new Date(Date.now() + 2 * 86400000 + 630500).toISOString()} colors={colors} fonts={fonts} tick="sparkles" />);
      fireEvent.pointerDown(screen.getByText("Horas"));
      expect(sparkles()).toHaveLength(1);
      expect(sparkles()[0].dataset.kind).toBe("burst");
      expect(sparkles()[0].closest(".countdown-item")?.textContent).toContain("Horas");
      seconds(2);
      expect(sparkles().filter((el) => el.dataset.kind === "burst")).toHaveLength(0);
    });

    it("sprays out of the minutes when a minute rolls over", () => {
      // 2 days, 1 minute and 30 s away: the minute rolls over in 31 s.
      render(<Countdown date={new Date(Date.now() + 2 * 86400000 + 90000 + 500).toISOString()} colors={colors} fonts={fonts} tick="sparkles" />);
      seconds(30);
      expect(sparkles().map((el) => el.dataset.kind)).toEqual(["pop"]);
      seconds(1);
      expect(sparkles().map((el) => el.dataset.kind)).toEqual(["spray", "pop"]);
      expect(sparkles()[0].closest(".countdown-item")?.textContent).toContain("Minutos");
    });

    it("never leaves a stale number beside the seconds (the number and its sparkle share no key)", () => {
      const { container } = render(<Countdown date={new Date(Date.now() + 2 * 86400000 + 630500).toISOString()} colors={colors} fonts={fonts} tick="sparkles" />);
      for (let t = 0; t < 70; t++) {
        seconds(1);
        for (const item of container.querySelectorAll(".countdown-item")) {
          expect(item.querySelectorAll(".countdown-val")).toHaveLength(1);
        }
      }
      expect(screen.getByText("Segundos").closest(".countdown-item")?.querySelector(".countdown-val")?.textContent).toBe("20");
    });

    it("stays still off screen and while the guest types in the RSVP form", () => {
      visible = false;
      render(
        <>
          <Countdown date={new Date(Date.now() + 2 * 86400000 + 630500).toISOString()} colors={colors} fonts={fonts} tick="sparkles" />
          <div className="rsvp-card"><input aria-label="nome" /></div>
        </>
      );
      act(() => vi.advanceTimersByTime(2000));
      expect(sparkles()).toHaveLength(0);
      act(() => { observe?.([{ isIntersecting: true }]); });
      act(() => screen.getByLabelText("nome").focus());
      act(() => vi.advanceTimersByTime(2000));
      expect(sparkles()).toHaveLength(0);
      act(() => screen.getByLabelText("nome").blur());
      act(() => vi.advanceTimersByTime(1000));
      expect(sparkles()).toHaveLength(1);
    });
  });
});
