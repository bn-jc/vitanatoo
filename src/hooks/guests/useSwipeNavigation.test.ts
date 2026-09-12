import { describe, it, expect, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import type { TouchEvent } from "react";
import { useSwipeNavigation } from "./useSwipeNavigation";

function touch(x: number, y: number) {
  return { clientX: x, clientY: y } as Touch;
}

function makeTouchEvent(startX: number, startY: number, endX: number, endY: number) {
  const start = { touches: [touch(startX, startY)] } as unknown as TouchEvent;
  const end = { changedTouches: [touch(endX, endY)] } as unknown as TouchEvent;
  return { start, end };
}

describe("useSwipeNavigation", () => {
  it("swiping right (positive diffX past threshold) goes to the previous item", () => {
    const setQueueIndex = vi.fn();
    const { result } = renderHook(() => useSwipeNavigation(1, 3, setQueueIndex));
    const { start, end } = makeTouchEvent(0, 0, 100, 0);
    act(() => {
      result.current.handleTouchStart(start);
      result.current.handleTouchEnd(end);
    });
    expect(setQueueIndex).toHaveBeenCalledWith(expect.any(Function));
    expect(setQueueIndex.mock.calls[0][0](1)).toBe(0);
  });

  it("swiping left (negative diffX past threshold) goes to the next item", () => {
    const setQueueIndex = vi.fn();
    const { result } = renderHook(() => useSwipeNavigation(0, 3, setQueueIndex));
    const { start, end } = makeTouchEvent(100, 0, 0, 0);
    act(() => {
      result.current.handleTouchStart(start);
      result.current.handleTouchEnd(end);
    });
    expect(setQueueIndex.mock.calls[0][0](0)).toBe(1);
  });

  it("does nothing when already at the first item and swiping right", () => {
    const setQueueIndex = vi.fn();
    const { result } = renderHook(() => useSwipeNavigation(0, 3, setQueueIndex));
    const { start, end } = makeTouchEvent(0, 0, 100, 0);
    act(() => {
      result.current.handleTouchStart(start);
      result.current.handleTouchEnd(end);
    });
    expect(setQueueIndex).not.toHaveBeenCalled();
  });

  it("does nothing when already at the last item and swiping left", () => {
    const setQueueIndex = vi.fn();
    const { result } = renderHook(() => useSwipeNavigation(2, 3, setQueueIndex));
    const { start, end } = makeTouchEvent(100, 0, 0, 0);
    act(() => {
      result.current.handleTouchStart(start);
      result.current.handleTouchEnd(end);
    });
    expect(setQueueIndex).not.toHaveBeenCalled();
  });

  it("ignores a swipe below the 50px threshold", () => {
    const setQueueIndex = vi.fn();
    const { result } = renderHook(() => useSwipeNavigation(1, 3, setQueueIndex));
    const { start, end } = makeTouchEvent(0, 0, 30, 0);
    act(() => {
      result.current.handleTouchStart(start);
      result.current.handleTouchEnd(end);
    });
    expect(setQueueIndex).not.toHaveBeenCalled();
  });

  it("ignores a predominantly vertical swipe", () => {
    const setQueueIndex = vi.fn();
    const { result } = renderHook(() => useSwipeNavigation(1, 3, setQueueIndex));
    const { start, end } = makeTouchEvent(0, 0, 60, 100);
    act(() => {
      result.current.handleTouchStart(start);
      result.current.handleTouchEnd(end);
    });
    expect(setQueueIndex).not.toHaveBeenCalled();
  });

  it("does nothing on touchend without a preceding touchstart", () => {
    const setQueueIndex = vi.fn();
    const { result } = renderHook(() => useSwipeNavigation(1, 3, setQueueIndex));
    const { end } = makeTouchEvent(0, 0, 100, 0);
    act(() => result.current.handleTouchEnd(end));
    expect(setQueueIndex).not.toHaveBeenCalled();
  });
});
