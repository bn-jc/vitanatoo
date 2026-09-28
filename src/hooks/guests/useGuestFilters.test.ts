import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useGuestFilters } from "./useGuestFilters";
import type { Guest } from "@/lib/invitations";
import { UNGROUPED_FILTER } from "@/lib/guests/groups";

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return { id: "g1", name: "Ana", phone: "841234567", status: "PENDING", count: 1, invitationId: "inv1", ...overrides } as Guest;
}

describe("useGuestFilters", () => {
  it("returns all guests when statusFilter is not one of the known statuses (defaults to ALL)", () => {
    const guests = [makeGuest({ id: "1", status: "CONFIRMED" }), makeGuest({ id: "2", status: "PENDING" })];
    const { result } = renderHook(() => useGuestFilters({ guests, statusFilter: "ALL" }));
    expect(result.current.filteredGuests).toHaveLength(2);
  });

  it("filters by status", () => {
    const guests = [
      makeGuest({ id: "1", status: "CONFIRMED" }),
      makeGuest({ id: "2", status: "PENDING" }),
      makeGuest({ id: "3", status: "DECLINED" }),
    ];
    const { result, rerender } = renderHook(
      ({ statusFilter }) => useGuestFilters({ guests, statusFilter }),
      { initialProps: { statusFilter: "CONFIRMED" } }
    );
    expect(result.current.filteredGuests.map((g) => g.id)).toEqual(["1"]);

    rerender({ statusFilter: "DECLINED" });
    expect(result.current.filteredGuests.map((g) => g.id)).toEqual(["3"]);
  });

  it("filters by group, including guests with no group", () => {
    const guests = [
      makeGuest({ id: "1", groupId: "grp-a" }),
      makeGuest({ id: "2", groupId: "grp-b" }),
      makeGuest({ id: "3", groupId: null }),
      makeGuest({ id: "4" }),
    ];
    const { result, rerender } = renderHook(
      ({ groupFilter }) => useGuestFilters({ guests, statusFilter: "ALL", groupFilter }),
      { initialProps: { groupFilter: "grp-a" } }
    );
    expect(result.current.filteredGuests.map((g) => g.id)).toEqual(["1"]);

    rerender({ groupFilter: UNGROUPED_FILTER });
    expect(result.current.filteredGuests.map((g) => g.id)).toEqual(["3", "4"]);

    rerender({ groupFilter: "ALL" });
    expect(result.current.filteredGuests).toHaveLength(4);
  });

  it("combines the group and status filters", () => {
    const guests = [
      makeGuest({ id: "1", groupId: "grp-a", status: "CONFIRMED" }),
      makeGuest({ id: "2", groupId: "grp-a", status: "PENDING" }),
      makeGuest({ id: "3", groupId: "grp-b", status: "CONFIRMED" }),
    ];
    const { result } = renderHook(() => useGuestFilters({ guests, statusFilter: "CONFIRMED", groupFilter: "grp-a" }));
    expect(result.current.filteredGuests.map((g) => g.id)).toEqual(["1"]);
  });

  it("filters by search term against name or phone", () => {
    const guests = [
      makeGuest({ id: "1", name: "Ana Costa", phone: "841111111" }),
      makeGuest({ id: "2", name: "Bruno Silva", phone: "842222222" }),
    ];
    const { result } = renderHook(() => useGuestFilters({ guests, statusFilter: "ALL" }));
    act(() => result.current.setSearchTerm("ana"));
    expect(result.current.filteredGuests.map((g) => g.id)).toEqual(["1"]);

    act(() => result.current.setSearchTerm("842222222"));
    expect(result.current.filteredGuests.map((g) => g.id)).toEqual(["2"]);
  });

  it("toggleSelect adds and removes an id", () => {
    const { result } = renderHook(() => useGuestFilters({ guests: [makeGuest()], statusFilter: "ALL" }));
    act(() => result.current.toggleSelect("g1"));
    expect(result.current.selectedIds).toEqual(["g1"]);
    act(() => result.current.toggleSelect("g1"));
    expect(result.current.selectedIds).toEqual([]);
  });

  it("isAllFilteredSelected is false when the filtered list is empty", () => {
    const { result } = renderHook(() => useGuestFilters({ guests: [], statusFilter: "ALL" }));
    expect(result.current.isAllFilteredSelected).toBe(false);
  });

  it("toggleSelectAll selects every filtered guest, then deselects them", () => {
    const guests = [makeGuest({ id: "1" }), makeGuest({ id: "2" })];
    const { result } = renderHook(() => useGuestFilters({ guests, statusFilter: "ALL" }));

    act(() => result.current.toggleSelectAll());
    expect(result.current.selectedIds.sort()).toEqual(["1", "2"]);
    expect(result.current.isAllFilteredSelected).toBe(true);

    act(() => result.current.toggleSelectAll());
    expect(result.current.selectedIds).toEqual([]);
  });

  it("toggleSelectAll's deselect branch only removes ids within the current filter, leaving others untouched", () => {
    // "2" is selected but outside the CONFIRMED filter — deselecting the
    // (fully-selected) filtered view should leave "2" selected.
    const guests = [makeGuest({ id: "1", status: "CONFIRMED" }), makeGuest({ id: "2", status: "PENDING" })];
    const { result } = renderHook(() => useGuestFilters({ guests, statusFilter: "CONFIRMED" }));
    act(() => result.current.setSelectedIds(["1", "2"]));
    expect(result.current.isAllFilteredSelected).toBe(true);
    act(() => result.current.toggleSelectAll());
    expect(result.current.selectedIds).toEqual(["2"]);
  });

  it("clears selections when statusFilter changes", () => {
    const guests = [makeGuest({ id: "1" })];
    const { result, rerender } = renderHook(
      ({ statusFilter }) => useGuestFilters({ guests, statusFilter }),
      { initialProps: { statusFilter: "ALL" } }
    );
    act(() => result.current.toggleSelect("1"));
    expect(result.current.selectedIds).toEqual(["1"]);
    rerender({ statusFilter: "CONFIRMED" });
    expect(result.current.selectedIds).toEqual([]);
  });

  it("clears selections when the search term changes", () => {
    const { result } = renderHook(() => useGuestFilters({ guests: [makeGuest()], statusFilter: "ALL" }));
    act(() => result.current.toggleSelect("g1"));
    expect(result.current.selectedIds).toEqual(["g1"]);
    act(() => result.current.setSearchTerm("x"));
    expect(result.current.selectedIds).toEqual([]);
  });
});
