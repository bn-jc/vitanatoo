import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useMessageBuckets } from "./useMessageBuckets";
import type { Guest } from "@/lib/invitations";

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return {
    id: "g1",
    name: "Ana",
    phone: "841234567",
    status: "PENDING",
    count: 1,
    invitationId: "inv1",
    lastMessageStatus: null,
    lastMessageChannel: null,
    ...overrides,
  } as Guest;
}

describe("useMessageBuckets", () => {
  it("defaults to NOT_SENT: pending guests never successfully contacted", () => {
    const guests = [
      makeGuest({ id: "1", status: "PENDING" }),
      makeGuest({ id: "2", status: "PENDING", lastMessageStatus: "SENT" }),
      makeGuest({ id: "3", status: "CONFIRMED" }),
    ];
    const { result } = renderHook(() => useMessageBuckets(guests));
    expect(result.current.bucketGuests.map((g) => g.id)).toEqual(["1"]);
  });

  it("NUDGE: pending guests already successfully contacted", () => {
    const guests = [
      makeGuest({ id: "1", status: "PENDING" }),
      makeGuest({ id: "2", status: "PENDING", lastMessageStatus: "SENT" }),
    ];
    const { result } = renderHook(() => useMessageBuckets(guests));
    act(() => result.current.setFilter("NUDGE"));
    expect(result.current.bucketGuests.map((g) => g.id)).toEqual(["2"]);
  });

  it("CONFIRMED: confirmed guests whose latest attempt didn't fail", () => {
    const guests = [
      makeGuest({ id: "1", status: "CONFIRMED" }),
      makeGuest({ id: "2", status: "PENDING" }),
    ];
    const { result } = renderHook(() => useMessageBuckets(guests));
    act(() => result.current.setFilter("CONFIRMED"));
    expect(result.current.bucketGuests.map((g) => g.id)).toEqual(["1"]);
  });

  it("FAILED: any guest whose latest send attempt failed, confirmed or not", () => {
    const guests = [
      makeGuest({ id: "1", status: "PENDING", lastMessageStatus: "FAILED" }),
      makeGuest({ id: "2", status: "CONFIRMED", lastMessageStatus: "FAILED" }),
      makeGuest({ id: "3", status: "CONFIRMED" }),
    ];
    const { result } = renderHook(() => useMessageBuckets(guests));
    act(() => result.current.setFilter("FAILED"));
    expect(result.current.bucketGuests.map((g) => g.id).sort()).toEqual(["1", "2"]);
    expect(result.current.counts.FAILED).toBe(2);
    expect(result.current.counts.CONFIRMED).toBe(1);
  });

  it("ALL: every guest regardless of status", () => {
    const guests = [makeGuest({ id: "1", status: "CONFIRMED" }), makeGuest({ id: "2", status: "DECLINED" })];
    const { result } = renderHook(() => useMessageBuckets(guests));
    act(() => result.current.setFilter("ALL"));
    expect(result.current.bucketGuests).toHaveLength(2);
  });

  it("further filters the bucket by search term (name or phone)", () => {
    const guests = [
      makeGuest({ id: "1", name: "Ana Costa", phone: "841111111", status: "PENDING" }),
      makeGuest({ id: "2", name: "Bruno Silva", phone: "842222222", status: "PENDING" }),
    ];
    const { result } = renderHook(() => useMessageBuckets(guests));
    act(() => result.current.setSearchTerm("bruno"));
    expect(result.current.bucketGuests.map((g) => g.id)).toEqual(["2"]);
  });

  it("clears the search term when switching buckets", () => {
    const guests = [makeGuest({ id: "1", status: "PENDING" }), makeGuest({ id: "2", status: "CONFIRMED" })];
    const { result } = renderHook(() => useMessageBuckets(guests));
    act(() => result.current.setSearchTerm("ana"));
    act(() => result.current.setFilter("CONFIRMED"));
    expect(result.current.searchTerm).toBe("");
  });

  it("counts every bucket independently of the active filter", () => {
    const guests = [
      makeGuest({ id: "1", status: "PENDING" }),
      makeGuest({ id: "2", status: "PENDING", lastMessageStatus: "SENT" }),
      makeGuest({ id: "3", status: "CONFIRMED" }),
      makeGuest({ id: "4", status: "DECLINED" }),
    ];
    const { result } = renderHook(() => useMessageBuckets(guests));
    expect(result.current.counts).toEqual({ NOT_SENT: 1, NUDGE: 1, OPENED: 0, CONFIRMED: 1, FAILED: 0, ALL: 4 });
  });

  it("lists the pending guests who opened their invitation, sent by the app or not", () => {
    const guests = [
      makeGuest({ id: "1", status: "PENDING", openedCount: 2 }),
      makeGuest({ id: "2", status: "PENDING", lastMessageStatus: "SENT", openedCount: 1 }),
      makeGuest({ id: "3", status: "PENDING", lastMessageStatus: "SENT", openedCount: 0 }),
      makeGuest({ id: "4", status: "CONFIRMED", openedCount: 3 }),
    ];
    const { result } = renderHook(() => useMessageBuckets(guests));
    expect(result.current.counts.OPENED).toBe(2);
    act(() => result.current.setFilter("OPENED"));
    expect(result.current.bucketGuests.map((g) => g.id)).toEqual(["1", "2"]);
    // Still counted in their own buckets too.
    expect(result.current.counts).toMatchObject({ NOT_SENT: 1, NUDGE: 2, CONFIRMED: 1 });
  });

  it("narrows every bucket and its count to one group, kept across buckets", () => {
    const guests = [
      makeGuest({ id: "1", groupId: "fam" }),
      makeGuest({ id: "2", groupId: "fam", status: "CONFIRMED" }),
      makeGuest({ id: "3", groupId: "work", status: "CONFIRMED" }),
      makeGuest({ id: "4" }),
    ];
    const { result } = renderHook(() => useMessageBuckets(guests));
    act(() => result.current.setGroupFilter("fam"));
    expect(result.current.bucketGuests.map((g) => g.id)).toEqual(["1"]);
    expect(result.current.counts).toMatchObject({ NOT_SENT: 1, CONFIRMED: 1, ALL: 2 });
    act(() => result.current.setFilter("CONFIRMED"));
    expect(result.current.groupFilter).toBe("fam");
    expect(result.current.bucketGuests.map((g) => g.id)).toEqual(["2"]);
    // The pills count the bucket across every group.
    expect(result.current.bucketAllGroups.map((g) => g.id)).toEqual(["2", "3"]);
  });
});
