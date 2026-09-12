import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";

vi.mock("@/lib/invitations", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/invitations")>();
  return { ...actual, saveGuest: vi.fn(), deleteGuest: vi.fn() };
});

import { saveGuest, deleteGuest, type Guest, type Invitation } from "@/lib/invitations";
import { useGuestCrud, type ConfirmModalState } from "./useGuestCrud";

const saveGuestMock = vi.mocked(saveGuest);
const deleteGuestMock = vi.mocked(deleteGuest);

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return { id: "g1", name: "Ana", phone: "841234567", status: "PENDING", count: 1, invitationId: "inv1", ...overrides } as Guest;
}

function setup(overrides: { inv?: Partial<Invitation> | null; guests?: Guest[]; selectedIds?: string[] } = {}) {
  const setGuests = vi.fn();
  const setSelectedIds = vi.fn();
  const setConfirmModal = vi.fn();
  const onNavigateToUpgrade = vi.fn();
  const onSuccess = vi.fn();
  const onError = vi.fn();

  const inv = overrides.inv === null ? null : ({ isPaid: true, tier: "tier1", ...overrides.inv } as Invitation);

  const { result } = renderHook(() =>
    useGuestCrud({
      invitationId: "inv1",
      inv,
      guests: overrides.guests ?? [],
      setGuests,
      selectedIds: overrides.selectedIds ?? [],
      setSelectedIds,
      setConfirmModal,
      onNavigateToUpgrade,
      onSuccess,
      onError,
    })
  );

  return { result, setGuests, setSelectedIds, setConfirmModal, onNavigateToUpgrade, onSuccess, onError };
}

beforeEach(() => {
  saveGuestMock.mockReset();
  deleteGuestMock.mockReset();
});

describe("useGuestCrud.handleAddGuest", () => {
  it("saves the guest and reports success when under the tier limit", async () => {
    const saved = makeGuest();
    saveGuestMock.mockResolvedValue(saved);
    const onAdded = vi.fn();
    const { result, setGuests, onSuccess } = setup({ inv: { tier: "tier3" } });

    await act(() => result.current.handleAddGuest({ name: "Ana", phone: "841234567", count: 1, tableId: "", message: "" }, onAdded));

    expect(saveGuestMock).toHaveBeenCalled();
    expect(setGuests).toHaveBeenCalledWith(expect.any(Function));
    expect(setGuests.mock.calls[0][0]([])).toEqual([saved]);
    expect(onAdded).toHaveBeenCalled();
    expect(onSuccess).toHaveBeenCalledWith("Convidado adicionado!");
  });

  it("shows an upgrade prompt instead of saving when the tier limit would be exceeded", async () => {
    const { result, setConfirmModal } = setup({ inv: { tier: "tier1" }, guests: [makeGuest({ count: 99 })] });

    await act(() => result.current.handleAddGuest({ name: "Ana", phone: "", count: 5, tableId: "", message: "" }, vi.fn()));

    expect(saveGuestMock).not.toHaveBeenCalled();
    expect(setConfirmModal).toHaveBeenCalledWith(expect.objectContaining({ show: true, confirmText: "Fazer Upgrade" }));
  });

  it("reports the error message when saveGuest throws", async () => {
    saveGuestMock.mockRejectedValue(new Error("network down"));
    const { result, onError } = setup({ inv: { tier: "tier3" } });

    await act(() => result.current.handleAddGuest({ name: "Ana", phone: "", count: 1, tableId: "", message: "" }, vi.fn()));

    expect(onError).toHaveBeenCalledWith("network down");
  });
});

describe("useGuestCrud.handleToggleStatus", () => {
  it("blocks the action with a confirm modal when the invitation isn't paid", async () => {
    const { result, setConfirmModal } = setup({ inv: { isPaid: false }, guests: [makeGuest()] });
    await act(() => result.current.handleToggleStatus("g1"));
    expect(saveGuestMock).not.toHaveBeenCalled();
    expect(setConfirmModal).toHaveBeenCalledWith(expect.objectContaining({ title: "Ativação Necessária 💳" }));
  });

  it("does nothing if the guest isn't found", async () => {
    const { result } = setup({ guests: [] });
    await act(() => result.current.handleToggleStatus("missing"));
    expect(saveGuestMock).not.toHaveBeenCalled();
  });

  it.each([
    ["PENDING", "CONFIRMED"],
    ["CONFIRMED", "DECLINED"],
    ["DECLINED", "PENDING"],
  ])("cycles status %s -> %s", async (from, to) => {
    saveGuestMock.mockResolvedValue(makeGuest({ status: to as Guest["status"] }));
    const { result } = setup({ guests: [makeGuest({ status: from as Guest["status"] })] });
    await act(() => result.current.handleToggleStatus("g1"));
    expect(saveGuestMock).toHaveBeenCalledWith(expect.objectContaining({ status: to }));
  });

  it("updates state and reports success", async () => {
    const updated = makeGuest({ status: "CONFIRMED" });
    saveGuestMock.mockResolvedValue(updated);
    const { result, setGuests, onSuccess } = setup({ guests: [makeGuest()] });
    await act(() => result.current.handleToggleStatus("g1"));
    expect(setGuests.mock.calls[0][0]([makeGuest()])).toEqual([updated]);
    expect(onSuccess).toHaveBeenCalledWith("Status do convidado atualizado!");
  });
});

describe("useGuestCrud.handleDeleteGuest", () => {
  it("opens a confirm modal whose onConfirm deletes and updates state on success", async () => {
    deleteGuestMock.mockResolvedValue(true);
    const { result, setConfirmModal, setGuests, onSuccess } = setup({ guests: [makeGuest()] });

    result.current.handleDeleteGuest("g1");
    const modal = setConfirmModal.mock.calls[0][0] as ConfirmModalState;
    expect(modal.show).toBe(true);

    await act(() => modal.onConfirm());
    expect(deleteGuestMock).toHaveBeenCalledWith("g1");
    expect(setGuests.mock.calls[0][0]([makeGuest()])).toEqual([]);
    expect(onSuccess).toHaveBeenCalledWith("Convidado removido.");
  });

  it("does not update state when deletion fails", async () => {
    deleteGuestMock.mockResolvedValue(false);
    const { result, setConfirmModal, setGuests } = setup({ guests: [makeGuest()] });
    result.current.handleDeleteGuest("g1");
    const modal = setConfirmModal.mock.calls[0][0] as ConfirmModalState;
    await act(() => modal.onConfirm());
    expect(setGuests).not.toHaveBeenCalled();
  });
});

describe("useGuestCrud.handleBulkDelete", () => {
  it("does nothing when no guests are selected", () => {
    const { result, setConfirmModal } = setup({ selectedIds: [] });
    result.current.handleBulkDelete();
    expect(setConfirmModal).not.toHaveBeenCalled();
  });

  it("deletes every selected guest and clears the selection on confirm", async () => {
    deleteGuestMock.mockResolvedValue(true);
    const { result, setConfirmModal, setGuests, setSelectedIds, onSuccess } = setup({
      guests: [makeGuest({ id: "1" }), makeGuest({ id: "2" })],
      selectedIds: ["1", "2"],
    });

    result.current.handleBulkDelete();
    const modal = setConfirmModal.mock.calls[0][0] as ConfirmModalState;
    await act(() => modal.onConfirm());

    expect(deleteGuestMock).toHaveBeenCalledTimes(2);
    expect(setGuests.mock.calls[0][0]([makeGuest({ id: "1" }), makeGuest({ id: "2" })])).toEqual([]);
    expect(setSelectedIds).toHaveBeenCalledWith([]);
    expect(onSuccess).toHaveBeenCalledWith("Convidados removidos.");
  });
});

describe("useGuestCrud.handleBulkStatus", () => {
  it("blocks the action when the invitation isn't paid", async () => {
    const { result, setConfirmModal } = setup({ inv: { isPaid: false }, selectedIds: ["1"] });
    await act(() => result.current.handleBulkStatus("CONFIRMED"));
    expect(saveGuestMock).not.toHaveBeenCalled();
    expect(setConfirmModal).toHaveBeenCalled();
  });

  it("does nothing when no guests are selected", async () => {
    const { result } = setup({ selectedIds: [] });
    await act(() => result.current.handleBulkStatus("CONFIRMED"));
    expect(saveGuestMock).not.toHaveBeenCalled();
  });

  it("updates every selected guest's status, merges results, and clears the selection", async () => {
    saveGuestMock.mockImplementation(async (g) => ({ ...g, status: "CONFIRMED" }) as Guest);
    const { result, setGuests, setSelectedIds, onSuccess } = setup({
      guests: [makeGuest({ id: "1" }), makeGuest({ id: "2" })],
      selectedIds: ["1", "2"],
    });

    await act(() => result.current.handleBulkStatus("CONFIRMED"));

    expect(saveGuestMock).toHaveBeenCalledTimes(2);
    const merged = setGuests.mock.calls[0][0]([makeGuest({ id: "1" }), makeGuest({ id: "2" })]);
    expect(merged.every((g: Guest) => g.status === "CONFIRMED")).toBe(true);
    expect(setSelectedIds).toHaveBeenCalledWith([]);
    expect(onSuccess).toHaveBeenCalledWith("Status atualizado!");
  });
});
