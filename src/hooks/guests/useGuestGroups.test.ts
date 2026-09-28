import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";

vi.mock("@/lib/invitations", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/invitations")>();
  return { ...actual, createGuestGroup: vi.fn(), renameGuestGroup: vi.fn(), deleteGuestGroup: vi.fn() };
});

import { createGuestGroup, renameGuestGroup, deleteGuestGroup, type Guest, type GuestGroup } from "@/lib/invitations";
import { useGuestGroups } from "./useGuestGroups";
import type { ConfirmModalState } from "./useGuestCrud";

const createMock = vi.mocked(createGuestGroup);
const renameMock = vi.mocked(renameGuestGroup);
const deleteMock = vi.mocked(deleteGuestGroup);

const group: GuestGroup = { id: "grp1", name: "Amigos", invitationId: "inv1" };

function setup(overrides: { guests?: Guest[]; groupFilter?: string } = {}) {
  const fns = {
    setGuests: vi.fn(),
    setGroups: vi.fn(),
    setGroupFilter: vi.fn(),
    setConfirmModal: vi.fn(),
    onSuccess: vi.fn(),
    onError: vi.fn(),
  };
  const { result } = renderHook(() =>
    useGuestGroups({
      invitationId: "inv1",
      guests: overrides.guests ?? [],
      groupFilter: overrides.groupFilter ?? "ALL",
      ...fns,
    })
  );
  return { result, ...fns };
}

beforeEach(() => {
  createMock.mockReset();
  renameMock.mockReset();
  deleteMock.mockReset();
});

describe("useGuestGroups", () => {
  it("creates a group and appends it", async () => {
    createMock.mockResolvedValue(group);
    const { result, setGroups, onSuccess } = setup();
    let ok = false;
    await act(async () => { ok = await result.current.handleCreateGroup("Amigos"); });
    expect(ok).toBe(true);
    expect(createMock).toHaveBeenCalledWith("inv1", "Amigos");
    expect(setGroups.mock.calls[0][0]([])).toEqual([group]);
    expect(onSuccess).toHaveBeenCalledWith('Grupo "Amigos" criado.');
  });

  it("reports the server's error (e.g. a duplicate) and resolves false", async () => {
    createMock.mockRejectedValue(new Error("Já existe um grupo com este nome."));
    const { result, setGroups, onError } = setup();
    let ok = true;
    await act(async () => { ok = await result.current.handleCreateGroup("Amigos"); });
    expect(ok).toBe(false);
    expect(setGroups).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith("Já existe um grupo com este nome.");
  });

  it("renames a group in place", async () => {
    renameMock.mockResolvedValue({ ...group, name: "Amigos do Noivo" });
    const { result, setGroups } = setup();
    await act(async () => { await result.current.handleRenameGroup("grp1", "Amigos do Noivo"); });
    expect(setGroups.mock.calls[0][0]([group])).toEqual([{ ...group, name: "Amigos do Noivo" }]);
  });

  it("asks before deleting, then ungroups its guests and resets a filter pointing at it", async () => {
    deleteMock.mockResolvedValue();
    const guests = [
      { id: "g1", groupId: "grp1", count: 1 },
      { id: "g2", groupId: "grp2", count: 1 },
    ] as Guest[];
    const { result, setConfirmModal, setGroups, setGuests, setGroupFilter } = setup({ guests, groupFilter: "grp1" });

    act(() => result.current.handleDeleteGroup(group));
    const modal = setConfirmModal.mock.calls[0][0] as ConfirmModalState;
    expect(modal.description).toContain("1 convidados");
    expect(deleteMock).not.toHaveBeenCalled();

    await act(async () => { await modal.onConfirm(); });
    expect(deleteMock).toHaveBeenCalledWith("grp1");
    expect(setGroups.mock.calls[0][0]([group])).toEqual([]);
    expect(setGuests.mock.calls[0][0](guests).map((g: Guest) => g.groupId)).toEqual([null, "grp2"]);
    expect(setGroupFilter).toHaveBeenCalledWith("ALL");
  });
});
