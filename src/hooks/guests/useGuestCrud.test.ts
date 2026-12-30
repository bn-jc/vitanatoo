import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";

vi.mock("@/lib/invitations", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/invitations")>();
  return { ...actual, saveGuest: vi.fn(), deleteGuest: vi.fn(), assignGuestGroup: vi.fn(), batchUpdateGuests: vi.fn() };
});

import { saveGuest, deleteGuest, assignGuestGroup, batchUpdateGuests, type Guest } from "@/lib/invitations";
import { useGuestCrud, type ConfirmModalState } from "./useGuestCrud";

const saveGuestMock = vi.mocked(saveGuest);
const deleteGuestMock = vi.mocked(deleteGuest);
const assignGuestGroupMock = vi.mocked(assignGuestGroup);
const batchMock = vi.mocked(batchUpdateGuests);

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return { id: "g1", name: "Ana", phone: "841234567", status: "PENDING", count: 1, invitationId: "inv1", ...overrides } as Guest;
}

function setup(overrides: { guests?: Guest[]; selectedIds?: string[] } = {}) {
  const setGuests = vi.fn();
  const setSelectedIds = vi.fn();
  const setConfirmModal = vi.fn();
  const onSuccess = vi.fn();
  const onError = vi.fn();

  const { result } = renderHook(() =>
    useGuestCrud({
      invitationId: "inv1",
      guests: overrides.guests ?? [],
      setGuests,
      selectedIds: overrides.selectedIds ?? [],
      setSelectedIds,
      setConfirmModal,
      onSuccess,
      onError,
    })
  );

  return { result, setGuests, setSelectedIds, setConfirmModal, onSuccess, onError };
}

beforeEach(() => {
  saveGuestMock.mockReset();
  deleteGuestMock.mockReset();
  batchMock.mockReset();
  assignGuestGroupMock.mockReset();
});

describe("useGuestCrud.handleAddGuest", () => {
  it("saves the guest and reports success", async () => {
    const saved = makeGuest();
    saveGuestMock.mockResolvedValue(saved);
    const onAdded = vi.fn();
    const { result, setGuests, onSuccess } = setup();

    await act(() => result.current.handleAddGuest({ name: "Ana", phone: "841234567", count: 1, tableId: "", groupId: "", message: "", slug: "" }, onAdded));

    expect(saveGuestMock).toHaveBeenCalled();
    expect(setGuests).toHaveBeenCalledWith(expect.any(Function));
    expect(setGuests.mock.calls[0][0]([])).toEqual([saved]);
    expect(onAdded).toHaveBeenCalled();
    expect(onSuccess).toHaveBeenCalledWith("Convidado adicionado!");
  });

  it("reports the error message when saveGuest throws", async () => {
    saveGuestMock.mockRejectedValue(new Error("network down"));
    const { result, onError } = setup();

    await act(() => result.current.handleAddGuest({ name: "Ana", phone: "", count: 1, tableId: "", groupId: "", message: "", slug: "" }, vi.fn()));

    expect(onError).toHaveBeenCalledWith("network down");
  });
});

describe("useGuestCrud.handleUpdateGuest", () => {
  it("does nothing if the guest isn't found", async () => {
    const { result } = setup({ guests: [] });
    await act(() => result.current.handleUpdateGuest("missing", { name: "Ana", phone: "", count: 1, tableId: "", groupId: "", message: "", slug: "" }, vi.fn()));
    expect(saveGuestMock).not.toHaveBeenCalled();
  });

  it("saves the merged guest, updates state, and reports success", async () => {
    const saved = makeGuest({ name: "Ana Updated", count: 2 });
    saveGuestMock.mockResolvedValue(saved);
    const onSaved = vi.fn();
    const { result, setGuests, onSuccess } = setup({ guests: [makeGuest()] });

    await act(() => result.current.handleUpdateGuest("g1", { name: "Ana Updated", phone: "841234567", count: 2, tableId: "", groupId: "", message: "", slug: "" }, onSaved));

    expect(saveGuestMock).toHaveBeenCalledWith(expect.objectContaining({ id: "g1", name: "Ana Updated", count: 2 }));
    expect(setGuests.mock.calls[0][0]([makeGuest()])).toEqual([saved]);
    expect(onSaved).toHaveBeenCalled();
    expect(onSuccess).toHaveBeenCalledWith("Convidado atualizado!");
  });

  it("saves the answer picked in the drawer, and leaves it alone when none was", async () => {
    saveGuestMock.mockResolvedValue(makeGuest());
    const { result } = setup({ guests: [makeGuest({ status: "CONFIRMED" })] });
    const form = { name: "Ana", phone: "", count: 1, tableId: "", groupId: "", message: "", slug: "" };
    await act(() => result.current.handleUpdateGuest("g1", form, vi.fn()));
    expect(saveGuestMock).toHaveBeenLastCalledWith(expect.objectContaining({ status: "CONFIRMED" }));
    await act(() => result.current.handleUpdateGuest("g1", { ...form, status: "DECLINED" }, vi.fn()));
    expect(saveGuestMock).toHaveBeenLastCalledWith(expect.objectContaining({ status: "DECLINED" }));
  });

  it("sends only the companion names the party size still shows, blanks dropped", async () => {
    saveGuestMock.mockResolvedValue(makeGuest());
    const { result } = setup({ guests: [makeGuest()] });

    await act(() => result.current.handleUpdateGuest("g1", { name: "Ana", phone: "", count: 2, tableId: "", groupId: "", message: "", slug: "", companionNames: [" Rui ", "Sara"] }, vi.fn()));

    expect(saveGuestMock).toHaveBeenCalledWith(expect.objectContaining({ companionNames: JSON.stringify(["Rui"]) }));
  });

  it("keeps only one companion name per other person coming", async () => {
    saveGuestMock.mockResolvedValue(makeGuest());
    const { result } = setup({ guests: [makeGuest()] });
    const form = { name: "Ana", phone: "", count: 4, tableId: "", groupId: "", message: "", slug: "", attendingCount: 2, companionNames: ["Rui", "Sara", "Tó"] };
    await act(() => result.current.handleUpdateGuest("g1", form, vi.fn()));
    expect(saveGuestMock).toHaveBeenLastCalledWith(expect.objectContaining({ companionNames: JSON.stringify(["Rui"]) }));
  });

  it("sends how many are coming, or null for everyone", async () => {
    saveGuestMock.mockResolvedValue(makeGuest());
    const { result } = setup({ guests: [makeGuest()] });
    const form = { name: "Ana", phone: "", count: 4, tableId: "", groupId: "", message: "", slug: "" };
    await act(() => result.current.handleUpdateGuest("g1", { ...form, attendingCount: 3 }, vi.fn()));
    expect(saveGuestMock).toHaveBeenLastCalledWith(expect.objectContaining({ attendingCount: 3 }));
    await act(() => result.current.handleUpdateGuest("g1", { ...form, attendingCount: 4 }, vi.fn()));
    expect(saveGuestMock).toHaveBeenLastCalledWith(expect.objectContaining({ attendingCount: null }));
  });

  it("sends groupId null when the group is cleared, so the server actually removes it", async () => {
    saveGuestMock.mockResolvedValue(makeGuest());
    const { result } = setup({ guests: [makeGuest({ groupId: "grp1" })] });

    await act(() => result.current.handleUpdateGuest("g1", { name: "Ana", phone: "", count: 1, tableId: "", groupId: "", message: "", slug: "" }, vi.fn()));

    expect(saveGuestMock).toHaveBeenCalledWith(expect.objectContaining({ groupId: null }));
  });

  it("reports the error message when saveGuest throws", async () => {
    saveGuestMock.mockRejectedValue(new Error("network down"));
    const { result, onError } = setup({ guests: [makeGuest()] });

    await act(() => result.current.handleUpdateGuest("g1", { name: "Ana", phone: "", count: 1, tableId: "", groupId: "", message: "", slug: "" }, vi.fn()));

    expect(onError).toHaveBeenCalledWith("network down");
  });
});

describe("useGuestCrud.handleSetStatus", () => {
  it("does nothing if the guest isn't found", async () => {
    const { result } = setup({ guests: [] });
    await act(() => result.current.handleSetStatus("missing", "CONFIRMED"));
    expect(saveGuestMock).not.toHaveBeenCalled();
  });

  it("does nothing when the answer doesn't change", async () => {
    const { result } = setup({ guests: [makeGuest({ status: "CONFIRMED" })] });
    await act(() => result.current.handleSetStatus("g1", "CONFIRMED"));
    expect(saveGuestMock).not.toHaveBeenCalled();
  });

  it("saves the picked answer, updates state and says what changed", async () => {
    const updated = makeGuest({ status: "DECLINED" });
    saveGuestMock.mockResolvedValue(updated);
    const { result, setGuests, onSuccess } = setup({ guests: [makeGuest()] });
    await act(() => result.current.handleSetStatus("g1", "DECLINED"));
    expect(saveGuestMock).toHaveBeenCalledWith(expect.objectContaining({ status: "DECLINED" }));
    expect(setGuests.mock.calls[0][0]([makeGuest()])).toEqual([updated]);
    expect(onSuccess).toHaveBeenCalledWith("Ana: Recusado.");
  });
});

describe("useGuestCrud failures are reported", () => {
  it("reports a status change that fails instead of failing silently", async () => {
    saveGuestMock.mockRejectedValue(new Error("Sem ligação"));
    const { result, setGuests, onError } = setup({ guests: [makeGuest()] });
    await act(() => result.current.handleSetStatus("g1", "CONFIRMED"));
    expect(setGuests).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith("Sem ligação");
  });

  it("reports a delete that fails", async () => {
    deleteGuestMock.mockResolvedValue(false);
    const { result, setConfirmModal, onError } = setup({ guests: [makeGuest()] });
    result.current.handleDeleteGuest("g1");
    await act(() => (setConfirmModal.mock.calls[0][0] as ConfirmModalState).onConfirm());
    expect(onError).toHaveBeenCalledWith("Não foi possível remover o convidado. Tente novamente.");
  });

  it("keeps the selection when a bulk delete fails", async () => {
    batchMock.mockRejectedValue(new Error("Sem ligação"));
    const { result, setConfirmModal, setGuests, setSelectedIds, onError } = setup({
      guests: [makeGuest({ id: "1" }), makeGuest({ id: "2" })],
      selectedIds: ["1", "2"],
    });
    result.current.handleBulkDelete();
    await act(() => (setConfirmModal.mock.calls[0][0] as ConfirmModalState).onConfirm());
    expect(setGuests).not.toHaveBeenCalled();
    expect(setSelectedIds).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith("Sem ligação");
  });

  it("clears a guest's table with null, so the server actually unseats them", async () => {
    saveGuestMock.mockImplementation(async (g) => g);
    const { result } = setup({ guests: [makeGuest({ tableId: "t1" })] });
    await act(() => result.current.handleUpdateGuest(
      "g1",
      { name: "Ana", phone: "", count: 1, tableId: "", groupId: "", message: "", slug: "" },
      () => {},
    ));
    expect(saveGuestMock).toHaveBeenCalledWith(expect.objectContaining({ tableId: null }));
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

  it("calls the optional onDeleted callback after a successful delete", async () => {
    deleteGuestMock.mockResolvedValue(true);
    const onDeleted = vi.fn();
    const { result, setConfirmModal } = setup({ guests: [makeGuest()] });
    result.current.handleDeleteGuest("g1", onDeleted);
    const modal = setConfirmModal.mock.calls[0][0] as ConfirmModalState;
    await act(() => modal.onConfirm());
    expect(onDeleted).toHaveBeenCalled();
  });

  it("does not call onDeleted when deletion fails", async () => {
    deleteGuestMock.mockResolvedValue(false);
    const onDeleted = vi.fn();
    const { result, setConfirmModal } = setup({ guests: [makeGuest()] });
    result.current.handleDeleteGuest("g1", onDeleted);
    const modal = setConfirmModal.mock.calls[0][0] as ConfirmModalState;
    await act(() => modal.onConfirm());
    expect(onDeleted).not.toHaveBeenCalled();
  });
});

describe("useGuestCrud.handleBulkDelete", () => {
  it("does nothing when no guests are selected", () => {
    const { result, setConfirmModal } = setup({ selectedIds: [] });
    result.current.handleBulkDelete();
    expect(setConfirmModal).not.toHaveBeenCalled();
  });

  it("deletes every selected guest in one request and clears the selection on confirm", async () => {
    batchMock.mockResolvedValue(2);
    const { result, setConfirmModal, setGuests, setSelectedIds, onSuccess } = setup({
      guests: [makeGuest({ id: "1" }), makeGuest({ id: "2" })],
      selectedIds: ["1", "2"],
    });

    result.current.handleBulkDelete();
    const modal = setConfirmModal.mock.calls[0][0] as ConfirmModalState;
    await act(() => modal.onConfirm());

    expect(batchMock).toHaveBeenCalledWith("inv1", ["1", "2"], { action: "delete" });
    expect(deleteGuestMock).not.toHaveBeenCalled();
    expect(setGuests.mock.calls[0][0]([makeGuest({ id: "1" }), makeGuest({ id: "2" })])).toEqual([]);
    expect(setSelectedIds).toHaveBeenCalledWith([]);
    expect(onSuccess).toHaveBeenCalledWith("2 convidados removidos.");
  });
});

describe("useGuestCrud.handleBulkStatus", () => {
  it("does nothing when no guests are selected", async () => {
    const { result } = setup({ selectedIds: [] });
    await act(() => result.current.handleBulkStatus("CONFIRMED"));
    expect(saveGuestMock).not.toHaveBeenCalled();
  });

  it("sets every selected guest's answer in one request and clears the selection", async () => {
    batchMock.mockResolvedValue(2);
    const { result, setGuests, setSelectedIds, onSuccess } = setup({
      guests: [makeGuest({ id: "1" }), makeGuest({ id: "2" })],
      selectedIds: ["1", "2"],
    });

    await act(() => result.current.handleBulkStatus("DECLINED"));

    expect(batchMock).toHaveBeenCalledWith("inv1", ["1", "2"], { action: "status", status: "DECLINED" });
    expect(saveGuestMock).not.toHaveBeenCalled();
    const merged = setGuests.mock.calls[0][0]([makeGuest({ id: "1" }), makeGuest({ id: "2" }), makeGuest({ id: "3" })]);
    expect(merged.map((g: Guest) => g.status)).toEqual(["DECLINED", "DECLINED", "PENDING"]);
    expect(setSelectedIds).toHaveBeenCalledWith([]);
    expect(onSuccess).toHaveBeenCalledWith("2 convidados marcados como recusado.");
  });
});

describe("useGuestCrud.handleBulkTable", () => {
  it("seats every selected guest at the table in one request", async () => {
    batchMock.mockResolvedValue(2);
    const { result, setGuests, onSuccess } = setup({ guests: [makeGuest({ id: "1" }), makeGuest({ id: "2" })], selectedIds: ["1", "2"] });
    await act(() => result.current.handleBulkTable({ id: "t1", name: "Mesa 3", capacity: 8, invitationId: "inv1" }));
    expect(batchMock).toHaveBeenCalledWith("inv1", ["1", "2"], { action: "table", tableId: "t1" });
    expect(setGuests.mock.calls[0][0]([makeGuest({ id: "1" })])[0].tableId).toBe("t1");
    expect(onSuccess).toHaveBeenCalledWith("2 convidados na Mesa 3.");
  });

  it("unseats them with null", async () => {
    batchMock.mockResolvedValue(1);
    const { result, onSuccess } = setup({ guests: [makeGuest({ id: "1", tableId: "t1" })], selectedIds: ["1"] });
    await act(() => result.current.handleBulkTable(null));
    expect(batchMock).toHaveBeenCalledWith("inv1", ["1"], { action: "table", tableId: null });
    expect(onSuccess).toHaveBeenCalledWith("1 convidado ficou sem mesa.");
  });
});

describe("useGuestCrud.handleBulkGroup", () => {
  it("assigns the selected guests to the group in one request and clears the selection", async () => {
    assignGuestGroupMock.mockResolvedValue(2);
    const guests = [makeGuest({ id: "g1" }), makeGuest({ id: "g2" }), makeGuest({ id: "g3" })];
    const { result, setGuests, setSelectedIds, onSuccess } = setup({ guests, selectedIds: ["g1", "g2"] });

    await act(() => result.current.handleBulkGroup("grp1", "Amigos"));

    expect(assignGuestGroupMock).toHaveBeenCalledWith("inv1", ["g1", "g2"], "grp1");
    expect(setGuests.mock.calls[0][0](guests).map((g: Guest) => g.groupId)).toEqual(["grp1", "grp1", undefined]);
    expect(setSelectedIds).toHaveBeenCalledWith([]);
    expect(onSuccess).toHaveBeenCalledWith('2 convidados movidos para "Amigos".');
  });

  it("removes the group when groupId is null", async () => {
    assignGuestGroupMock.mockResolvedValue(1);
    const { result, onSuccess } = setup({ guests: [makeGuest({ groupId: "grp1" })], selectedIds: ["g1"] });

    await act(() => result.current.handleBulkGroup(null, ""));

    expect(assignGuestGroupMock).toHaveBeenCalledWith("inv1", ["g1"], null);
    expect(onSuccess).toHaveBeenCalledWith("1 convidado ficou sem grupo.");
  });

  it("reports the error and keeps the selection when the request fails", async () => {
    assignGuestGroupMock.mockRejectedValue(new Error("Grupo inválido."));
    const { result, setGuests, setSelectedIds, onError } = setup({ guests: [makeGuest()], selectedIds: ["g1"] });

    await act(() => result.current.handleBulkGroup("grp1", "Amigos"));

    expect(onError).toHaveBeenCalledWith("Grupo inválido.");
    expect(setGuests).not.toHaveBeenCalled();
    expect(setSelectedIds).not.toHaveBeenCalled();
  });
});
