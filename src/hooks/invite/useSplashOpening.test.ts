import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Invitation } from "@/lib/invitations";
import { EARLY_TAP_SCRIPT } from "@/lib/early-tap";
import { useSplashOpening } from "./useSplashOpening";

const inv = (over: Partial<Invitation> = {}) => ({ id: "inv1", splashStyle: "envelope", ...over }) as Invitation;
const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
/** What the browser does with the script sent in the page. */
const pageArrives = () => { new Function(EARLY_TAP_SCRIPT)(); };

beforeEach(() => { vi.useFakeTimers(); localStorage.clear(); });
afterEach(() => { vi.useRealTimers(); document.body.innerHTML = ""; });

describe("useSplashOpening", () => {
  it("opens the envelope: flap, the card held out to read, then the invitation", () => {
    const { result } = renderHook(() => useSplashOpening(inv()));
    act(() => result.current.openInvite());
    wait(700);
    expect(result.current.envelopeState).toBe("open");
    wait(2800);
    expect(result.current.isOpened).toBe(false);
    wait(800);
    expect(result.current.isOpened).toBe(true);
  });

  it("moves on at a tap while the card is held out, but not at a double tap on the seal", () => {
    const { result } = renderHook(() => useSplashOpening(inv()));
    act(() => { result.current.openInvite(); result.current.openInvite(); });
    wait(700);
    expect(result.current.envelopeState).toBe("open");
    act(() => result.current.openInvite());
    wait(800);
    expect(result.current.isOpened).toBe(true);
  });

  it.each([["knot", 1500], ["candle", 1300], ["slash", 1000], ["penalty", 1600]] as const)("lets the %s cover finish its gesture before it fades", (splashStyle, gesture) => {
    const { result } = renderHook(() => useSplashOpening(inv({ splashStyle })));
    act(() => { result.current.openInvite(); result.current.openInvite(); });
    expect(result.current.envelopeState).toBe("opening");
    wait(gesture - 1);
    expect(result.current.isClosing).toBe(false);
    wait(1);
    expect(result.current.isClosing).toBe(true);
    wait(800);
    expect(result.current.isOpened).toBe(true);
  });

  it("opens in under a second, without the photo again, for a guest who comes back", () => {
    const again = inv({ splashReveal: true, splashImage: "/a.jpg" });
    const first = renderHook(() => useSplashOpening(again, true));
    act(() => first.result.current.openInvite());
    wait(700); wait(2800); wait(800);
    expect(first.result.current.revealing).toBe(true);
    first.unmount();

    const second = renderHook(() => useSplashOpening(again, true));
    act(() => second.result.current.openInvite());
    wait(800);
    expect(second.result.current.isOpened).toBe(true);
    expect(second.result.current.revealing).toBe(false);
  });

  it("plays it whole every time for the owner and on a demo", () => {
    for (let visit = 0; visit < 2; visit++) {
      const { result, unmount } = renderHook(() => useSplashOpening(inv()));
      act(() => result.current.openInvite());
      wait(800);
      expect(result.current.isOpened).toBe(false);
      unmount();
    }
  });

  it("keeps a tap from before the page could answer, says so, and opens with it", () => {
    document.body.innerHTML = '<div data-opens-invite><b id="seal">x</b></div><p id="other">y</p>';
    pageArrives();
    document.getElementById("other")!.click();
    expect(document.documentElement).not.toHaveAttribute("data-opening");
    document.getElementById("seal")!.click();
    expect(document.documentElement).toHaveAttribute("data-opening");

    const { result } = renderHook(() => useSplashOpening(inv()));
    expect(document.documentElement).not.toHaveAttribute("data-opening");
    expect(result.current.envelopeState).toBe("opening");
  });

  it("waits for a tap when there was none", () => {
    pageArrives();
    const { result } = renderHook(() => useSplashOpening(inv()));
    expect(result.current.envelopeState).toBe("closed");
  });
});
