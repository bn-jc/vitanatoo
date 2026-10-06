import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";

vi.mock("@/lib/invitations", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/invitations")>();
  return { ...actual, saveGuest: vi.fn(), deleteGuest: vi.fn(), assignGuestGroup: vi.fn() };
});

import { saveGuest, deleteGuest, assignGuestGroup, type Guest } from "@/lib/invitations";
import { useGuestCrud, type ConfirmModalState } from "./useGuestCrud";

const saveGuestMock = vi.mocked(saveGuest);
const deleteGuestMock = vi.mocked(deleteGuest);
const assignGuestGroupMock = vi.mocked(assignGuestGroup);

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
  assignGuestGroupMock.mockReset();
});

describe("useGuestCrud.handleAddGuest", () => {
  it("saves the guest and reports success", async () => {
    const saved = makeGuest();
    saveGuestMock.mockResolvedValue(saved);
    const onAdded = vi.fn();
    const { result, setGuests, onSuccess } = setup();

    await act(() => result.current.handleAddGuest({ name: "Ana", phone: "841234567", count: 1, childrenCount: 0, tableId: "", groupId: "", message: "", slug: "" }, onAdded));

    expect(saveGuestMock).toHaveBeenCalled();
    expect(setGuests).toHaveBeenCalledWith(expect.any(Function));
    expect(setGuests.mock.calls[0][0]([])).toEqual([saved]);
    expect(onAdded).toHaveBeenCalled();
    expect(onSuccess).toHaveBeenCalledWith("Convidado adicionado!");
  });

  it("reports the error message when saveGuest throws", async () => {
    saveGuestMock.mockRejectedValue(new Error("network down"));
    const { result, onError } = setup();

    await act(() => result.current.handleAddGuest({ name: "Ana", phone: "", count: 1, childrenCount: 0, tableId: "", groupId: "", message: "", slug: "" }, vi.fn()));

    expect(onError).toHaveBeenCalledWith("network down");
  });
});

describe("useGuestCrud.handleUpdateGuest", () => {
  it("does nothing if the guest isn't found", async () => {
    const { result } = setup({ guests: [] });
    await act(() => result.current.handleUpdateGuest("missing", { name: "Ana", phone: "", count: 1, childrenCount: 0, tableId: "", groupId: "", message: "", slug: "" }, vi.fn()));
    expect(saveGuestMock).not.toHaveBeenCalled();
  });

  it("saves the merged guest, updates state, and reports success", async () => {
    const saved = makeGuest({ name: "Ana Updated", count: 2 });
    saveGuestMock.mockResolvedValue(saved);
    const onSaved = vi.fn();
    const { result, setGuests, onSuccess } = setup({ guests: [makeGuest()] });

    await act(() => result.current.handleUpdateGuest("g1", { name: "Ana Updated", phone: "841234567", count: 2, childrenCount: 0, tableId: "", groupId: "", message: "", slug: "" }, onSaved));

    expect(saveGuestMock).toHaveBeenCalledWith(expect.objectContaining({ id: "g1", name: "Ana Updated", count: 2 }));
    expect(setGuests.mock.calls[0][0]([makeGuest()])).toEqual([saved]);
    expect(onSaved).toHaveBeenCalled();
    expect(onSuccess).toHaveBeenCalledWith("Convidado atualizado!");
  });

  it("sends groupId null when the group is cleared, so the server actually removes it", async () => {
    saveGuestMock.mockResolvedValue(makeGuest());
    const { result } = setup({ guests: [makeGuest({ groupId: "grp1" })] });

    await act(() => result.current.handleUpdateGuest("g1", { name: "Ana", phone: "", count: 1, childrenCount: 0, tableId: "", groupId: "", message: "", slug: "" }, vi.fn()));

    expect(saveGuestMock).toHaveBeenCalledWith(expect.objectContaining({ groupId: null }));
  });

  it("reports the error message when saveGuest throws", async () => {
    saveGuestMock.mockRejectedValue(new Error("network down"));
    const { result, onError } = setup({ guests: [makeGuest()] });

    await act(() => result.current.handleUpdateGuest("g1", { name: "Ana", phone: "", count: 1, childrenCount: 0, tableId: "", groupId: "", message: "", slug: "" }, vi.fn()));

    expect(onError).toHaveBeenCalledWith("network down");
  });
});

describe("useGuestCrud.handleToggleStatus", () => {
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
    expect(onSuccess).toHaveBeenCalledWith("Ana: Confirmado.");
  });
});

describe("useGuestCrud failures are reported", () => {
  it("reports a status change that fails instead of failing silently", async () => {
    saveGuestMock.mockRejectedValue(new Error("Sem ligação"));
    const { result, setGuests, onError } = setup({ guests: [makeGuest()] });
    await act(() => result.current.handleToggleStatus("g1"));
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

  it("only removes the guests that were actually deleted, keeping the rest selected", async () => {
    deleteGuestMock.mockImplementation(async (id) => id === "1");
    const { result, setConfirmModal, setGuests, setSelectedIds, onError, onSuccess } = setup({
      guests: [makeGuest({ id: "1" }), makeGuest({ id: "2" })],
      selectedIds: ["1", "2"],
    });
    result.current.handleBulkDelete();
    await act(() => (setConfirmModal.mock.calls[0][0] as ConfirmModalState).onConfirm());
    expect(setGuests.mock.calls[0][0]([makeGuest({ id: "1" }), makeGuest({ id: "2" })]).map((g: Guest) => g.id)).toEqual(["2"]);
    expect(setSelectedIds).toHaveBeenCalledWith(["2"]);
    expect(onSuccess).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith("1 de 2 convidados não foram removidos (continuam selecionados). Tente novamente.");
  });

  it("clears a guest's table with null, so the server actually unseats them", async () => {
    saveGuestMock.mockImplementation(async (g) => g);
    const { result } = setup({ guests: [makeGuest({ tableId: "t1" })] });
    await act(() => result.current.handleUpdateGuest(
      "g1",
      { name: "Ana", phone: "", count: 1, childrenCount: 0, tableId: "", groupId: "", message: "", slug: "" },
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
    expect(onSuccess).toHaveBeenCalledWith("2 convidados removidos.");
  });
});

describe("useGuestCrud.handleBulkStatus", () => {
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
    expect(onSuccess).toHaveBeenCalledWith("2 convidados marcados como confirmado.");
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
