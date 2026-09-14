import { describe, it, expect, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useSharedGuestIds } from "./useSharedGuestIds";

beforeEach(() => {
  localStorage.clear();
});

describe("useSharedGuestIds", () => {
  it("starts empty when nothing is saved", () => {
    const { result } = renderHook(() => useSharedGuestIds("inv1"));
    expect(result.current.sharedGuestIds).toEqual([]);
  });

  it("loads a previously saved list for the invitation", () => {
    localStorage.setItem("vitanatoo_shared_guests_inv1", JSON.stringify(["g1", "g2"]));
    const { result } = renderHook(() => useSharedGuestIds("inv1"));
    expect(result.current.sharedGuestIds).toEqual(["g1", "g2"]);
  });

  it("marks a guest as shared and persists it", () => {
    const { result } = renderHook(() => useSharedGuestIds("inv1"));
    act(() => result.current.markAsShared("g1"));
    expect(result.current.sharedGuestIds).toEqual(["g1"]);
    expect(JSON.parse(localStorage.getItem("vitanatoo_shared_guests_inv1")!)).toEqual(["g1"]);
  });

  it("does not duplicate an already-shared guest", () => {
    const { result } = renderHook(() => useSharedGuestIds("inv1"));
    act(() => result.current.markAsShared("g1"));
    act(() => result.current.markAsShared("g1"));
    expect(result.current.sharedGuestIds).toEqual(["g1"]);
  });

  it("unmarks a shared guest and persists it", () => {
    const { result } = renderHook(() => useSharedGuestIds("inv1"));
    act(() => result.current.markAsShared("g1"));
    act(() => result.current.unmarkAsShared("g1"));
    expect(result.current.sharedGuestIds).toEqual([]);
    expect(JSON.parse(localStorage.getItem("vitanatoo_shared_guests_inv1")!)).toEqual([]);
  });

  it("keeps shared lists isolated per invitation", () => {
    const { result: a } = renderHook(() => useSharedGuestIds("inv1"));
    const { result: b } = renderHook(() => useSharedGuestIds("inv2"));
    act(() => a.current.markAsShared("g1"));
    expect(a.current.sharedGuestIds).toEqual(["g1"]);
    expect(b.current.sharedGuestIds).toEqual([]);
  });
});
