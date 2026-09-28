import type { Dispatch, SetStateAction } from "react";
import { saveGuest, deleteGuest, assignGuestGroup, type Guest } from "@/lib/invitations";

export interface ConfirmModalState {
  show: boolean;
  title: string;
  description: string;
  confirmText?: string;
  onConfirm: () => void;
}

export interface GuestFormValues {
  name: string;
  phone: string;
  count: number;
  childrenCount: number;
  tableId: string;
  /** Guest group id; blank = no group. */
  groupId: string;
  message: string;
  /** Custom URL slug override. Blank = auto-generate from name (create) / keep existing (edit). */
  slug: string;
}

interface UseGuestCrudParams {
  invitationId: string;
  guests: Guest[];
  setGuests: Dispatch<SetStateAction<Guest[]>>;
  selectedIds: string[];
  setSelectedIds: Dispatch<SetStateAction<string[]>>;
  setConfirmModal: Dispatch<SetStateAction<ConfirmModalState | null>>;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

export function useGuestCrud({
  invitationId,
  guests,
  setGuests,
  selectedIds,
  setSelectedIds,
  setConfirmModal,
  onSuccess,
  onError,
}: UseGuestCrudParams) {
  const handleAddGuest = async (guestForm: GuestFormValues, onAdded: () => void) => {
    // saveGuest decides create-vs-update from `!!guest.id` at runtime, so a
    // new guest is deliberately sent without one despite Guest.id being
    // required in the type - asserted at the call site below.
    const newGuest: Omit<Guest, "id"> = {
      invitationId,
      name: guestForm.name,
      phone: guestForm.phone,
      count: guestForm.count,
      childrenCount: guestForm.childrenCount,
      status: "PENDING",
      tableId: guestForm.tableId || undefined,
      groupId: guestForm.groupId || null,
      message: guestForm.message || undefined,
      slug: guestForm.slug.trim() || undefined,
    };

    try {
      const saved = await saveGuest(newGuest as Guest);
      if (saved) {
        setGuests((prev) => [...prev, saved]);
        onAdded();
        onSuccess("Convidado adicionado!");
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : "Erro ao adicionar convidado.");
    }
  };

  const handleUpdateGuest = async (guestId: string, guestForm: GuestFormValues, onSaved: () => void) => {
    const existing = guests.find((g) => g.id === guestId);
    if (!existing) return;

    try {
      const saved = await saveGuest({
        ...existing,
        name: guestForm.name,
        phone: guestForm.phone,
        count: guestForm.count,
        childrenCount: guestForm.childrenCount,
        tableId: guestForm.tableId || undefined,
        // null (not undefined) so choosing "Sem grupo" actually clears it.
        groupId: guestForm.groupId || null,
        message: guestForm.message || undefined,
        slug: guestForm.slug.trim() || undefined,
      });
      if (saved) {
        setGuests((prev) => prev.map((g) => (g.id === guestId ? saved : g)));
        onSaved();
        onSuccess("Convidado atualizado!");
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : "Erro ao atualizar convidado.");
    }
  };

  const handleToggleStatus = async (gId: string) => {
    const g = guests.find((x) => x.id === gId);
    if (!g) return;
    let newStatus: "PENDING" | "CONFIRMED" | "DECLINED" = "PENDING";
    if (g.status === "PENDING") newStatus = "CONFIRMED";
    else if (g.status === "CONFIRMED") newStatus = "DECLINED";
    else if (g.status === "DECLINED") newStatus = "PENDING";

    const updated = await saveGuest({ ...g, status: newStatus });
    if (updated) {
      setGuests((prev) => prev.map((x) => (x.id === gId ? updated : x)));
      onSuccess("Status do convidado atualizado!");
    }
  };

  const handleDeleteGuest = (gId: string, onDeleted?: () => void) => {
    setConfirmModal({
      show: true,
      title: "Remover Convidado",
      description: "Tem a certeza que deseja remover este convidado permanentemente?",
      onConfirm: async () => {
        const ok = await deleteGuest(gId);
        if (ok) {
          setGuests((prev) => prev.filter((g) => g.id !== gId));
          onSuccess("Convidado removido.");
          onDeleted?.();
        }
      },
    });
  };

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    setConfirmModal({
      show: true,
      title: "Remover Selecionados",
      description: `Tem a certeza que deseja remover os ${selectedIds.length} convidados selecionados permanentemente?`,
      onConfirm: async () => {
        for (const gid of selectedIds) {
          await deleteGuest(gid);
        }
        setGuests((prev) => prev.filter((g) => !selectedIds.includes(g.id)));
        setSelectedIds([]);
        onSuccess("Convidados removidos.");
      },
    });
  };

  const handleBulkStatus = async (status: "CONFIRMED" | "PENDING") => {
    if (selectedIds.length === 0) return;

    const updatedGuests: Guest[] = [];
    for (const gid of selectedIds) {
      const g = guests.find((x) => x.id === gid);
      if (g) {
        const updated = await saveGuest({ ...g, status });
        if (updated) updatedGuests.push(updated);
      }
    }
    setGuests((prev) =>
      prev.map((g) => {
        const found = updatedGuests.find((ug) => ug.id === g.id);
        return found || g;
      })
    );
    setSelectedIds([]);
    onSuccess("Status atualizado!");
  };

  /** Moves the selected guests into `groupId` (null = no group) in one request. */
  const handleBulkGroup = async (groupId: string | null, groupName: string) => {
    if (selectedIds.length === 0) return;
    const ids = selectedIds;
    try {
      await assignGuestGroup(invitationId, ids, groupId);
      setGuests((prev) => prev.map((g) => (ids.includes(g.id) ? { ...g, groupId } : g)));
      setSelectedIds([]);
      const n = ids.length;
      const who = n === 1 ? "1 convidado" : `${n} convidados`;
      onSuccess(groupId
        ? `${who} ${n === 1 ? "movido" : "movidos"} para "${groupName}".`
        : `${who} ${n === 1 ? "ficou" : "ficaram"} sem grupo.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Erro ao mudar o grupo.");
    }
  };

  return {
    handleAddGuest,
    handleUpdateGuest,
    handleToggleStatus,
    handleDeleteGuest,
    handleBulkDelete,
    handleBulkStatus,
    handleBulkGroup,
  };
}
