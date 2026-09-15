import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useMessageSelection } from "./useMessageSelection";
import type { Guest } from "@/lib/invitations";

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return { id: "g1", name: "Ana", status: "PENDING", count: 1, invitationId: "inv1", ...overrides } as Guest;
}

describe("useMessageSelection", () => {
  it("starts with nothing selected", () => {
    const { result } = renderHook(() => useMessageSelection([makeGuest({ id: "1" })]));
    expect(result.current.selectedIds).toEqual([]);
    expect(result.current.isAllSelected).toBe(false);
  });

  it("toggles a single guest in and out of the selection", () => {
    const guests = [makeGuest({ id: "1" }), makeGuest({ id: "2" })];
    const { result } = renderHook(() => useMessageSelection(guests));
    act(() => result.current.toggle("1"));
    expect(result.current.selectedIds).toEqual(["1"]);
    act(() => result.current.toggle("1"));
    expect(result.current.selectedIds).toEqual([]);
  });

  it("toggleAll selects everything visible, then clears on a second call", () => {
    const guests = [makeGuest({ id: "1" }), makeGuest({ id: "2" })];
    const { result } = renderHook(() => useMessageSelection(guests));
    act(() => result.current.toggleAll());
    expect(result.current.isAllSelected).toBe(true);
    expect(result.current.selectedIds.sort()).toEqual(["1", "2"]);
    act(() => result.current.toggleAll());
    expect(result.current.selectedIds).toEqual([]);
  });

  it("selectedGuests reflects the actual guest objects, not just ids", () => {
    const guests = [makeGuest({ id: "1", name: "Ana" }), makeGuest({ id: "2", name: "Bruno" })];
    const { result } = renderHook(() => useMessageSelection(guests));
    act(() => result.current.toggle("2"));
    expect(result.current.selectedGuests.map((g) => g.name)).toEqual(["Bruno"]);
  });

  it("clears the selection when the visible guest list changes", () => {
    const guestsA = [makeGuest({ id: "1" }), makeGuest({ id: "2" })];
    const { result, rerender } = renderHook(({ guests }) => useMessageSelection(guests), {
      initialProps: { guests: guestsA },
    });
    act(() => result.current.toggle("1"));
    expect(result.current.selectedIds).toEqual(["1"]);

    const guestsB = [makeGuest({ id: "3" })];
    rerender({ guests: guestsB });
    expect(result.current.selectedIds).toEqual([]);
  });

  it("clear empties the selection", () => {
    const guests = [makeGuest({ id: "1" })];
    const { result } = renderHook(() => useMessageSelection(guests));
    act(() => result.current.toggle("1"));
    act(() => result.current.clear());
    expect(result.current.selectedIds).toEqual([]);
  });
});
