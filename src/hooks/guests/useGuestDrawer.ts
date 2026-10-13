import { useState, type FormEvent } from "react";
import type { Guest, GuestGroup } from "@/lib/invitations";
import type { GuestFormValues } from "./useGuestCrud";
import { normalizeSearch } from "./useGuestFilters";
import { parseCompanionNames } from "@/lib/companion-names";

export const EMPTY_GUEST_FORM: GuestFormValues = { name: "", phone: "", count: 1, childrenCount: 0, tableId: "", groupId: "", message: "", slug: "" };

/**
 * A warning (never a block) when the guest being typed looks like one already
 * on the list: the same name, or the same phone number. `editingId` is the
 * guest being edited, who mustn't match themselves.
 */
export function findDuplicateWarning(guests: Guest[], form: GuestFormValues, editingId: string | null): string | null {
  const typedName = normalizeSearch(form.name);
  const typedPhone = form.phone.replace(/\D/g, "");
  const nameTwin = typedName.length >= 3 ? guests.find(g => g.id !== editingId && normalizeSearch(g.name) === typedName) : undefined;
  if (nameTwin) return `Já existe um convidado chamado "${nameTwin.name}".`;
  const phoneTwin = typedPhone.length >= 9 ? guests.find(g => g.id !== editingId && (g.phone ?? "").replace(/\D/g, "").endsWith(typedPhone.slice(-9))) : undefined;
  if (phoneTwin) return `Este telemóvel já é de "${phoneTwin.name}".`;
  return null;
}

interface UseGuestDrawerParams {
  guests: Guest[];
  groups: GuestGroup[];
  /** The group being viewed ("ALL" for none): a new guest starts out in it. */
  groupFilter: string;
  /** Loads the message history the drawer shows for a guest being edited. */
  loadLogs: () => void;
  addGuest: (form: GuestFormValues, onAdded: () => void) => Promise<void>;
  updateGuest: (guestId: string, form: GuestFormValues, onSaved: () => void) => Promise<void>;
  deleteGuest: (guestId: string, onDeleted: () => void) => void;
}

/** The add/edit guest drawer: which guest it's open on, its form, and saving. */
export function useGuestDrawer({ guests, groups, groupFilter, loadLogs, addGuest, updateGuest, deleteGuest }: UseGuestDrawerParams) {
  // "new" = create mode, a Guest = edit mode, null = closed
  const [drawerGuest, setDrawerGuest] = useState<Guest | "new" | null>(null);
  const [guestForm, setGuestForm] = useState<GuestFormValues>(EMPTY_GUEST_FORM);
  const [saving, setSaving] = useState(false);
  const editing = drawerGuest && drawerGuest !== "new" ? drawerGuest : null;

  const openCreate = () => {
    // While viewing one group, a new guest starts out in that group.
    setGuestForm({ ...EMPTY_GUEST_FORM, groupId: groups.some(g => g.id === groupFilter) ? groupFilter : "" });
    setDrawerGuest("new");
  };

  const openEdit = (guest: Guest) => {
    setGuestForm({
      name: guest.name,
      phone: guest.phone || "",
      count: guest.count,
      childrenCount: guest.childrenCount || 0,
      tableId: guest.tableId || "",
      groupId: guest.groupId || "",
      message: guest.message || "",
      slug: guest.slug || "",
      companionNames: parseCompanionNames(guest.companionNames),
      attendingCount: guest.attendingCount ?? null,
    });
    setDrawerGuest(guest);
    loadLogs();
  };

  const close = () => {
    setDrawerGuest(null);
    setGuestForm(EMPTY_GUEST_FORM);
  };

  const submit = async (e: FormEvent, addAnother = false) => {
    e.preventDefault();
    if (!guestForm.name.trim() || !drawerGuest) return;
    setSaving(true);
    try {
      if (drawerGuest === "new") {
        // "Guardar e adicionar outro": keep the drawer open for the next guest,
        // in the same group and table (people are often added family by family).
        const startNext = () => {
          setGuestForm({ ...EMPTY_GUEST_FORM, groupId: guestForm.groupId, tableId: guestForm.tableId });
          setTimeout(() => document.getElementById("guest-drawer-name")?.focus(), 0);
        };
        await addGuest(guestForm, addAnother ? startNext : close);
      } else {
        await updateGuest(drawerGuest.id, guestForm, close);
      }
    } finally {
      setSaving(false);
    }
  };

  const deleteCurrent = () => {
    if (editing) deleteGuest(editing.id, close);
  };

  return {
    drawerGuest,
    /** The guest being edited; null when closed or adding a new one. */
    editing,
    guestForm,
    setGuestForm,
    saving,
    openCreate,
    openEdit,
    close,
    submit,
    deleteCurrent,
    duplicateWarning: drawerGuest ? findDuplicateWarning(guests, guestForm, editing?.id ?? null) : null,
  };
}
