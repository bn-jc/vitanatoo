import { describe, it, expect, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import type { FormEvent } from "react";
import type { Guest, GuestGroup } from "@/lib/invitations";
import { useGuestDrawer, findDuplicateWarning, EMPTY_GUEST_FORM } from "./useGuestDrawer";

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return { id: "g1", name: "Ana Silva", phone: "841234567", status: "PENDING", count: 1, invitationId: "inv1", ...overrides } as Guest;
}

const event = { preventDefault: vi.fn() } as unknown as FormEvent;
const group: GuestGroup = { id: "grp1", name: "Amigos", invitationId: "inv1" };

function setup(overrides: { guests?: Guest[]; groupFilter?: string } = {}) {
  const fns = {
    loadLogs: vi.fn(),
    addGuest: vi.fn(async (_form, onAdded: () => void) => onAdded()),
    updateGuest: vi.fn(async (_id, _form, onSaved: () => void) => onSaved()),
    deleteGuest: vi.fn((_id, onDeleted: () => void) => onDeleted()),
  };
  const { result } = renderHook(() =>
    useGuestDrawer({
      guests: overrides.guests ?? [],
      groups: [group],
      groupFilter: overrides.groupFilter ?? "ALL",
      ...fns,
    })
  );
  return { result, ...fns };
}

describe("findDuplicateWarning", () => {
  const guests = [makeGuest()];

  it("flags the same name, ignoring case and accents", () => {
    expect(findDuplicateWarning(guests, { ...EMPTY_GUEST_FORM, name: "ana sílva" }, null)).toBe('Já existe um convidado chamado "Ana Silva".');
  });

  it("flags the same phone number, by its last 9 digits", () => {
    expect(findDuplicateWarning(guests, { ...EMPTY_GUEST_FORM, name: "Outro", phone: "+258 84 123 4567" }, null)).toBe('Este telemóvel já é de "Ana Silva".');
  });

  it("doesn't match the guest being edited, or input too short to tell", () => {
    expect(findDuplicateWarning(guests, { ...EMPTY_GUEST_FORM, name: "Ana Silva" }, "g1")).toBeNull();
    expect(findDuplicateWarning([makeGuest({ name: "Al" })], { ...EMPTY_GUEST_FORM, name: "Al", phone: "4567" }, null)).toBeNull();
  });
});

describe("useGuestDrawer", () => {
  it("starts a new guest in the group being viewed", () => {
    const { result } = setup({ groupFilter: "grp1" });
    act(() => result.current.openCreate());
    expect(result.current.drawerGuest).toBe("new");
    expect(result.current.guestForm.groupId).toBe("grp1");
  });

  it("starts a new guest with no group when viewing all, or a filter that isn't a group", () => {
    const { result } = setup({ groupFilter: "NONE" });
    act(() => result.current.openCreate());
    expect(result.current.guestForm.groupId).toBe("");
  });

  it("fills the form from the guest being edited and loads their history", () => {
    const guest = makeGuest({ tableId: "t1", groupId: "grp1", slug: "ana-silva-abcdefgh" });
    const { result, loadLogs } = setup({ guests: [guest] });
    act(() => result.current.openEdit(guest));
    expect(result.current.editing).toBe(guest);
    expect(result.current.guestForm).toMatchObject({ name: "Ana Silva", phone: "841234567", tableId: "t1", groupId: "grp1", slug: "ana-silva-abcdefgh" });
    expect(loadLogs).toHaveBeenCalled();
    // Editing someone doesn't warn that they match themselves.
    expect(result.current.duplicateWarning).toBeNull();
  });

  it("saves a new guest and closes", async () => {
    const { result, addGuest } = setup();
    act(() => result.current.openCreate());
    act(() => result.current.setGuestForm(f => ({ ...f, name: "Bruno" })));
    await act(() => result.current.submit(event));
    expect(addGuest).toHaveBeenCalledWith(expect.objectContaining({ name: "Bruno" }), expect.any(Function));
    expect(result.current.drawerGuest).toBeNull();
    expect(result.current.guestForm).toEqual(EMPTY_GUEST_FORM);
  });

  it("'add another' keeps the drawer open on the same group and table", async () => {
    const { result } = setup();
    act(() => result.current.openCreate());
    act(() => result.current.setGuestForm(f => ({ ...f, name: "Bruno", groupId: "grp1", tableId: "t1" })));
    await act(() => result.current.submit(event, true));
    expect(result.current.drawerGuest).toBe("new");
    expect(result.current.guestForm).toEqual({ ...EMPTY_GUEST_FORM, groupId: "grp1", tableId: "t1" });
  });

  it("doesn't save without a name", async () => {
    const { result, addGuest } = setup();
    act(() => result.current.openCreate());
    await act(() => result.current.submit(event));
    expect(addGuest).not.toHaveBeenCalled();
  });

  it("updates the guest being edited, and deletes them", async () => {
    const guest = makeGuest();
    const { result, updateGuest, deleteGuest } = setup({ guests: [guest] });
    act(() => result.current.openEdit(guest));
    await act(() => result.current.submit(event));
    expect(updateGuest).toHaveBeenCalledWith("g1", expect.objectContaining({ name: "Ana Silva" }), expect.any(Function));
    expect(result.current.drawerGuest).toBeNull();

    act(() => result.current.openEdit(guest));
    act(() => result.current.deleteCurrent());
    expect(deleteGuest).toHaveBeenCalledWith("g1", expect.any(Function));
    expect(result.current.drawerGuest).toBeNull();
  });
});
