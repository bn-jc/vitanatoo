import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useGuestFilters, GUEST_PAGE_SIZE } from "./useGuestFilters";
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

  it("finds a guest by the name of someone who comes with them", () => {
    const guests = [
      makeGuest({ id: "1", name: "Família Silva", count: 3, companionNames: JSON.stringify(["Rui Tembe", "Sara"]) }),
      makeGuest({ id: "2", name: "Bruno" }),
    ];
    const { result } = renderHook(() => useGuestFilters({ guests, statusFilter: "ALL" }));
    act(() => result.current.setSearchTerm("tembe"));
    expect(result.current.filteredGuests.map((g) => g.id)).toEqual(["1"]);
  });

  it("'Faltam nomes de acompanhantes' lists guests invited with others not all named, unless they declined", () => {
    const guests = [
      makeGuest({ id: "alone", count: 1 }),
      makeGuest({ id: "none", count: 3 }),
      makeGuest({ id: "some", count: 3, companionNames: JSON.stringify(["Rui"]) }),
      makeGuest({ id: "all", count: 3, companionNames: JSON.stringify(["Rui", "Sara"]) }),
      makeGuest({ id: "declined", count: 3, status: "DECLINED" }),
    ];
    const { result } = renderHook(() => useGuestFilters({ guests, statusFilter: "ALL" }));
    act(() => result.current.setQuickFilter("MISSING_COMPANIONS"));
    expect(result.current.filteredGuests.map((g) => g.id).sort()).toEqual(["none", "some"]);
  });

  it("'Vêm menos do que convidados' lists confirmed guests coming with fewer", () => {
    const guests = [
      makeGuest({ id: "fewer", count: 4, attendingCount: 3, status: "CONFIRMED" }),
      makeGuest({ id: "all", count: 4, status: "CONFIRMED" }),
      makeGuest({ id: "pending", count: 4, attendingCount: 2, status: "PENDING" }),
    ];
    const { result } = renderHook(() => useGuestFilters({ guests, statusFilter: "ALL" }));
    act(() => result.current.setQuickFilter("FEWER_COMING"));
    expect(result.current.filteredGuests.map((g) => g.id)).toEqual(["fewer"]);
  });

  it("toggleSelect adds and removes an id", () => {
    const { result } = renderHook(() => useGuestFilters({ guests: [makeGuest()], statusFilter: "ALL" }));
    act(() => result.current.toggleSelect("g1"));
    expect(result.current.selectedIds).toEqual(["g1"]);
    act(() => result.current.toggleSelect("g1"));
    expect(result.current.selectedIds).toEqual([]);
  });

  it("isAllVisibleSelected is false when the filtered list is empty", () => {
    const { result } = renderHook(() => useGuestFilters({ guests: [], statusFilter: "ALL" }));
    expect(result.current.isAllVisibleSelected).toBe(false);
  });

  it("toggleSelectAll selects every filtered guest, then deselects them", () => {
    const guests = [makeGuest({ id: "1" }), makeGuest({ id: "2" })];
    const { result } = renderHook(() => useGuestFilters({ guests, statusFilter: "ALL" }));

    act(() => result.current.toggleSelectAll());
    expect(result.current.selectedIds.sort()).toEqual(["1", "2"]);
    expect(result.current.isAllVisibleSelected).toBe(true);

    act(() => result.current.toggleSelectAll());
    expect(result.current.selectedIds).toEqual([]);
  });

  it("toggleSelectAll's deselect branch only removes ids within the current filter, leaving others untouched", () => {
    // "2" is selected but outside the CONFIRMED filter — deselecting the
    // (fully-selected) filtered view should leave "2" selected.
    const guests = [makeGuest({ id: "1", status: "CONFIRMED" }), makeGuest({ id: "2", status: "PENDING" })];
    const { result } = renderHook(() => useGuestFilters({ guests, statusFilter: "CONFIRMED" }));
    act(() => result.current.setSelectedIds(["1", "2"]));
    expect(result.current.isAllVisibleSelected).toBe(true);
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

  describe("working through a long list", () => {
    it("finds names without accents or case, and phones however they're spaced", () => {
      const guests = [
        makeGuest({ id: "1", name: "João Mondlane", phone: "841234567" }),
        makeGuest({ id: "2", name: "Ana", phone: "829999999" }),
      ];
      const { result } = renderHook(() => useGuestFilters({ guests, statusFilter: "ALL" }));
      act(() => result.current.setSearchTerm("JOAO"));
      expect(result.current.filteredGuests.map((g) => g.id)).toEqual(["1"]);
      act(() => result.current.setSearchTerm("84 123"));
      expect(result.current.filteredGuests.map((g) => g.id)).toEqual(["1"]);
    });

    it("narrows to the to-do views: no table, no phone, not sent, not opened, one table", () => {
      const guests = [
        makeGuest({ id: "seated", tableId: "t1", lastMessageStatus: "SENT", openedCount: 2 }),
        makeGuest({ id: "bare", tableId: null, phone: "", lastMessageStatus: null, openedCount: 0 }),
      ];
      const { result } = renderHook(() => useGuestFilters({ guests, statusFilter: "ALL" }));
      const ids = () => result.current.filteredGuests.map((g) => g.id);
      act(() => result.current.setQuickFilter("NO_TABLE"));
      expect(ids()).toEqual(["bare"]);
      act(() => result.current.setQuickFilter("NO_PHONE"));
      expect(ids()).toEqual(["bare"]);
      act(() => result.current.setQuickFilter("NOT_SENT"));
      expect(ids()).toEqual(["bare"]);
      act(() => result.current.setQuickFilter("NOT_OPENED"));
      expect(ids()).toEqual(["bare"]);
      act(() => result.current.setQuickFilter("table:t1"));
      expect(ids()).toEqual(["seated"]);
      expect(result.current.hasActiveFilters).toBe(true);
    });

    it("sorts by name, newest added, or latest answer", () => {
      const guests = [
        makeGuest({ id: "b", name: "Bruno", createdAt: "2026-01-01", respondedAt: "2026-03-01" }),
        makeGuest({ id: "a", name: "ana", createdAt: "2026-02-01", respondedAt: null }),
        makeGuest({ id: "c", name: "Célia", createdAt: "2026-01-15", respondedAt: "2026-04-01" }),
      ];
      const { result } = renderHook(() => useGuestFilters({ guests, statusFilter: "ALL" }));
      const ids = () => result.current.filteredGuests.map((g) => g.id);
      expect(ids()).toEqual(["a", "b", "c"]);
      act(() => result.current.setSort("recent"));
      expect(ids()).toEqual(["a", "c", "b"]);
      act(() => result.current.setSort("responded"));
      expect(ids()).toEqual(["c", "b", "a"]);
    });

    it("sorts by who opened their invitation most recently, those who never did last", () => {
      const guests = [
        makeGuest({ id: "never", name: "Abel", lastOpenedAt: null }),
        makeGuest({ id: "old", name: "Bruno", lastOpenedAt: "2026-09-01T10:00:00Z" }),
        makeGuest({ id: "new", name: "Célia", lastOpenedAt: "2026-10-09T10:00:00Z" }),
      ];
      const { result } = renderHook(() => useGuestFilters({ guests, statusFilter: "ALL" }));
      act(() => result.current.setSort("opened"));
      expect(result.current.filteredGuests.map((g) => g.id)).toEqual(["new", "old", "never"]);
    });

    it("shows the first page, then more on request; the header checkbox selects what's visible, the bulk bar the rest", () => {
      const guests = Array.from({ length: GUEST_PAGE_SIZE + 10 }, (_, i) => makeGuest({ id: String(i), name: `Convidado ${String(i).padStart(3, "0")}` }));
      const { result } = renderHook(() => useGuestFilters({ guests, statusFilter: "ALL" }));
      expect(result.current.visibleGuests).toHaveLength(GUEST_PAGE_SIZE);
      expect(result.current.hiddenCount).toBe(10);

      act(() => result.current.toggleSelectAll());
      expect(result.current.selectedIds).toHaveLength(GUEST_PAGE_SIZE);
      act(() => result.current.selectAllFiltered());
      expect(result.current.selectedIds).toHaveLength(GUEST_PAGE_SIZE + 10);

      act(() => result.current.showMore());
      expect(result.current.visibleGuests).toHaveLength(GUEST_PAGE_SIZE + 10);
      expect(result.current.hiddenCount).toBe(0);
    });
  });
});
