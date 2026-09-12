import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useAutoAdvance } from "./useAutoAdvance";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useAutoAdvance", () => {
  it("starts the countdown at 3", () => {
    const setQueueIndex = vi.fn();
    const { result } = renderHook(() => useAutoAdvance(5, setQueueIndex));
    act(() => result.current.startAutoAdvance());
    expect(result.current.autoAdvanceCountdown).toBe(3);
  });

  it("counts down to 0 over 3 seconds, then advances the queue index and resets", () => {
    const setQueueIndex = vi.fn();
    const { result } = renderHook(() => useAutoAdvance(5, setQueueIndex));
    act(() => result.current.startAutoAdvance());

    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.autoAdvanceCountdown).toBe(2);
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.autoAdvanceCountdown).toBe(1);
    act(() => vi.advanceTimersByTime(1000));
    // Countdown hits 0 synchronously on the render triggered by reaching 1->0's effect;
    // one more tick fires the "reached zero" branch.
    expect(setQueueIndex).toHaveBeenCalledTimes(1);
    expect(result.current.autoAdvanceCountdown).toBeNull();
  });

  it("caps the advanced index at queueLength - 1", () => {
    const setQueueIndex = vi.fn();
    const { result } = renderHook(() => useAutoAdvance(1, setQueueIndex));
    act(() => result.current.startAutoAdvance());
    // Advance in 1s increments — each tick's setTimeout is only scheduled
    // once React has re-rendered and re-run the effect for the prior tick,
    // which requires yielding between ticks rather than one big jump.
    act(() => vi.advanceTimersByTime(1000));
    act(() => vi.advanceTimersByTime(1000));
    act(() => vi.advanceTimersByTime(1000));
    const updater = setQueueIndex.mock.calls[0][0] as (prev: number) => number;
    expect(updater(0)).toBe(0); // Math.min(0+1, max(0, 1-1)) = min(1,0) = 0
  });

  it("cancelAutoAdvance stops the countdown immediately", () => {
    const setQueueIndex = vi.fn();
    const { result } = renderHook(() => useAutoAdvance(5, setQueueIndex));
    act(() => result.current.startAutoAdvance());
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.autoAdvanceCountdown).toBe(2);

    act(() => result.current.cancelAutoAdvance());
    expect(result.current.autoAdvanceCountdown).toBeNull();

    act(() => vi.advanceTimersByTime(5000));
    expect(setQueueIndex).not.toHaveBeenCalled();
  });

  it("uses the latest queue length even if it changed since startAutoAdvance was called", () => {
    const setQueueIndex = vi.fn();
    const { result, rerender } = renderHook(
      ({ length }) => useAutoAdvance(length, setQueueIndex),
      { initialProps: { length: 5 } }
    );
    act(() => result.current.startAutoAdvance());
    rerender({ length: 1 }); // queue shrank mid-countdown
    act(() => vi.advanceTimersByTime(1000));
    act(() => vi.advanceTimersByTime(1000));
    act(() => vi.advanceTimersByTime(1000));
    const updater = setQueueIndex.mock.calls[0][0] as (prev: number) => number;
    expect(updater(0)).toBe(0); // clamped against the NEW length (1), not the stale 5
  });
});
