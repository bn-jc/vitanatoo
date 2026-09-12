import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useBroadcastQueue } from "./useBroadcastQueue";
import type { Guest } from "@/lib/invitations";

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return { id: "g1", name: "Ana", phone: "841234567", status: "PENDING", count: 1, invitationId: "inv1", ...overrides } as Guest;
}

describe("useBroadcastQueue", () => {
  it("defaults to NOT_SENT: pending guests not yet shared", () => {
    const guests = [
      makeGuest({ id: "1", status: "PENDING" }),
      makeGuest({ id: "2", status: "PENDING" }),
      makeGuest({ id: "3", status: "CONFIRMED" }),
    ];
    const { result } = renderHook(() => useBroadcastQueue(guests, ["2"]));
    expect(result.current.activeQueue.map((g) => g.id)).toEqual(["1"]);
  });

  it("NUDGE: pending guests that have already been shared with", () => {
    const guests = [makeGuest({ id: "1", status: "PENDING" }), makeGuest({ id: "2", status: "PENDING" })];
    const { result } = renderHook(() => useBroadcastQueue(guests, ["2"]));
    act(() => result.current.setBroadcastFilter("NUDGE"));
    expect(result.current.activeQueue.map((g) => g.id)).toEqual(["2"]);
  });

  it("CONFIRMED: only confirmed guests, regardless of sharedGuestIds", () => {
    const guests = [makeGuest({ id: "1", status: "CONFIRMED" }), makeGuest({ id: "2", status: "PENDING" })];
    const { result } = renderHook(() => useBroadcastQueue(guests, []));
    act(() => result.current.setBroadcastFilter("CONFIRMED"));
    expect(result.current.activeQueue.map((g) => g.id)).toEqual(["1"]);
  });

  it("ALL: every guest regardless of status", () => {
    const guests = [makeGuest({ id: "1", status: "CONFIRMED" }), makeGuest({ id: "2", status: "DECLINED" })];
    const { result } = renderHook(() => useBroadcastQueue(guests, []));
    act(() => result.current.setBroadcastFilter("ALL"));
    expect(result.current.activeQueue).toHaveLength(2);
  });

  it("status comparison is case-insensitive", () => {
    const guests = [makeGuest({ id: "1", status: "pending" as Guest["status"] })];
    const { result } = renderHook(() => useBroadcastQueue(guests, []));
    expect(result.current.activeQueue.map((g) => g.id)).toEqual(["1"]);
  });

  it("further filters the queue by search term (name or phone)", () => {
    const guests = [
      makeGuest({ id: "1", name: "Ana Costa", phone: "841111111", status: "PENDING" }),
      makeGuest({ id: "2", name: "Bruno Silva", phone: "842222222", status: "PENDING" }),
    ];
    const { result } = renderHook(() => useBroadcastQueue(guests, []));
    act(() => result.current.setBroadcastSearchTerm("bruno"));
    expect(result.current.activeQueue.map((g) => g.id)).toEqual(["2"]);
  });

  it("clamps queueIndex down when the active queue shrinks below the current index", () => {
    const guests = [makeGuest({ id: "1", status: "PENDING" }), makeGuest({ id: "2", status: "PENDING" })];
    const { result, rerender } = renderHook(
      ({ guests, shared }) => useBroadcastQueue(guests, shared),
      { initialProps: { guests, shared: [] as string[] } }
    );
    act(() => result.current.setQueueIndex(1));
    expect(result.current.queueIndex).toBe(1);

    // Shrink the queue to a single item by marking "2" as shared (removed from NOT_SENT).
    rerender({ guests, shared: ["2"] });
    expect(result.current.activeQueue).toHaveLength(1);
    expect(result.current.queueIndex).toBe(0);
  });
});
