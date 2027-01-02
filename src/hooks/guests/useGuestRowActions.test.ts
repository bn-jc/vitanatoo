import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";

vi.mock("@/lib/invitations", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/invitations")>();
  return { ...actual, saveGuest: vi.fn() };
});

import { saveGuest, type Guest, type Table } from "@/lib/invitations";
import { useGuestRowActions } from "./useGuestRowActions";

const saveGuestMock = vi.mocked(saveGuest);
const guest = { id: "g1", name: "Ana", slug: "ana-abcdefgh", status: "PENDING", count: 1, invitationId: "inv1", tableId: "t1" } as Guest;
const tables = [{ id: "t1", name: "Mesa 1" }, { id: "t2", name: "Mesa 2" }] as Table[];

function setup() {
  const fns = { setGuests: vi.fn(), onSuccess: vi.fn(), onError: vi.fn() };
  const { result } = renderHook(() => useGuestRowActions({ eventSlug: "sabado", tables, ...fns }));
  return { result, ...fns };
}

beforeEach(() => {
  saveGuestMock.mockReset();
});

describe("copyLink", () => {
  it("copies the guest's link and ticks their row", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    const { result, onSuccess } = setup();
    await act(() => result.current.copyLink(guest));
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/sabado/ana-abcdefgh`);
    expect(result.current.copiedId).toBe("g1");
    expect(onSuccess).toHaveBeenCalledWith("Link copiado!");
  });

  it("shows the link when the clipboard can't be used", async () => {
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockRejectedValue(new Error("denied")) } });
    const { result, onError } = setup();
    await act(() => result.current.copyLink(guest));
    expect(onError).toHaveBeenCalledWith(expect.stringContaining("/sabado/ana-abcdefgh"));
    expect(result.current.copiedId).toBeNull();
  });
});

describe("changeTable", () => {
  it("seats the guest at the new table", async () => {
    const updated = { ...guest, tableId: "t2" };
    saveGuestMock.mockResolvedValue(updated);
    const { result, setGuests, onSuccess } = setup();
    await act(() => result.current.changeTable(guest, "t2"));
    expect(saveGuestMock).toHaveBeenCalledWith({ ...guest, tableId: "t2" });
    expect(setGuests.mock.calls[0][0]([guest])).toEqual([updated]);
    expect(onSuccess).toHaveBeenCalledWith("Mesa de Ana: Mesa 2.");
  });

  it("keeps the guest's contact status, which the saved row doesn't have", async () => {
    const contacted = { ...guest, lastMessageStatus: "SENT", lastMessageChannel: "WHATSAPP" } as Guest;
    saveGuestMock.mockResolvedValue({ ...guest, tableId: "t2" });
    const { result, setGuests } = setup();
    await act(() => result.current.changeTable(contacted, "t2"));
    expect(setGuests.mock.calls[0][0]([contacted])).toEqual([{ ...contacted, tableId: "t2" }]);
  });

  it("clears the table with null for 'Sem mesa'", async () => {
    saveGuestMock.mockResolvedValue({ ...guest, tableId: null });
    const { result, onSuccess } = setup();
    await act(() => result.current.changeTable(guest, ""));
    expect(saveGuestMock).toHaveBeenCalledWith({ ...guest, tableId: null });
    expect(onSuccess).toHaveBeenCalledWith("Ana ficou sem mesa.");
  });

  it("reports a failed save", async () => {
    saveGuestMock.mockRejectedValue(new Error("Sem ligação"));
    const { result, onError } = setup();
    await act(() => result.current.changeTable(guest, "t2"));
    expect(onError).toHaveBeenCalledWith("Sem ligação");
  });
});
